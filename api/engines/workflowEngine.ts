import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/config.js';
import logger from '../utils/logger.js';
import felEngine from './felEngine.js';
import type {
  Simulation,
  SimulationStatus,
  Approval,
  User,
} from '../../shared/index.js';

export class WorkflowEngine {
  async transitionStatus(
    simulationId: string,
    targetStatus: SimulationStatus,
    userId?: string,
    comments?: string
  ): Promise<Simulation> {
    await db.read();

    const simulation = db.data.simulations.find((s) => s.id === simulationId);
    if (!simulation) {
      throw new Error('Simulation not found');
    }

    const validTransitions = this.getValidTransitions(simulation.status);
    if (!validTransitions.includes(targetStatus)) {
      throw new Error(
        `Invalid status transition from ${simulation.status} to ${targetStatus}`
      );
    }

    if (targetStatus === 'awaiting_beam_approval') {
      logger.info(`Simulation ${simulationId} awaiting beam approval`);
    } else if (targetStatus === 'awaiting_radiation_approval') {
      logger.info(`Simulation ${simulationId} awaiting radiation approval`);
    } else if (targetStatus === 'approved') {
      logger.info(`Simulation ${simulationId} fully approved, pushing to beam time system`);
      await this.pushToBeamTimeSystem(simulationId);
    } else if (targetStatus === 'rolled_back') {
      logger.warn(`Simulation ${simulationId} rolled back`);
    }

    simulation.status = targetStatus;
    simulation.updatedAt = new Date().toISOString();

    await db.write();
    return simulation;
  }

  private getValidTransitions(currentStatus: SimulationStatus): SimulationStatus[] {
    const transitions: Record<SimulationStatus, SimulationStatus[]> = {
      pending_validation: ['parsing_params', 'error'],
      parsing_params: ['beam_transport', 'error'],
      beam_transport: ['radiation_generation', 'error', 'rolled_back'],
      radiation_generation: ['saturation_evaluation', 'error', 'rolled_back'],
      saturation_evaluation: ['completed', 'radiation_generation', 'error', 'rolled_back'],
      completed: ['awaiting_beam_approval', 'error', 'rolled_back'],
      awaiting_beam_approval: ['awaiting_radiation_approval', 'rolled_back', 'error'],
      awaiting_radiation_approval: ['approved', 'rolled_back', 'error'],
      approved: [],
      error: ['pending_validation', 'rolled_back'],
      rolled_back: ['pending_validation'],
    };

    return transitions[currentStatus] || [];
  }

  async approveBeamQuality(
    simulationId: string,
    approver: User,
    approved: boolean,
    comments?: string
  ): Promise<Approval> {
    await db.read();

    const simulation = db.data.simulations.find((s) => s.id === simulationId);
    if (!simulation) {
      throw new Error('Simulation not found');
    }

    if (simulation.status !== 'awaiting_beam_approval') {
      throw new Error('Simulation is not awaiting beam approval');
    }

    const approval: Approval = {
      id: uuidv4(),
      simulationId,
      type: 'beam_quality',
      approverId: approver.id,
      approverName: approver.name,
      status: approved ? 'approved' : 'rejected',
      comments,
      createdAt: new Date().toISOString(),
    };

    db.data.approvals.push(approval);

    if (approved) {
      simulation.status = 'awaiting_radiation_approval';
    } else {
      simulation.status = 'rolled_back';
    }

    simulation.updatedAt = new Date().toISOString();
    await db.write();

    logger.info(
      `Beam quality ${approved ? 'approved' : 'rejected'} for simulation ${simulationId} by ${approver.name}`
    );

    return approval;
  }

  async approveRadiationPerformance(
    simulationId: string,
    approver: User,
    approved: boolean,
    comments?: string
  ): Promise<Approval> {
    await db.read();

    const simulation = db.data.simulations.find((s) => s.id === simulationId);
    if (!simulation) {
      throw new Error('Simulation not found');
    }

    if (simulation.status !== 'awaiting_radiation_approval') {
      throw new Error('Simulation is not awaiting radiation approval');
    }

    const approval: Approval = {
      id: uuidv4(),
      simulationId,
      type: 'radiation_performance',
      approverId: approver.id,
      approverName: approver.name,
      status: approved ? 'approved' : 'rejected',
      comments,
      createdAt: new Date().toISOString(),
    };

    db.data.approvals.push(approval);

    if (approved) {
      simulation.status = 'approved';
      await this.pushToBeamTimeSystem(simulationId);
    } else {
      simulation.status = 'rolled_back';
    }

    simulation.updatedAt = new Date().toISOString();
    await db.write();

    logger.info(
      `Radiation performance ${approved ? 'approved' : 'rejected'} for simulation ${simulationId} by ${approver.name}`
    );

    return approval;
  }

  async retrySimulation(simulationId: string, userId: string): Promise<Simulation> {
    await db.read();

    const simulation = db.data.simulations.find((s) => s.id === simulationId);
    if (!simulation) {
      throw new Error('Simulation not found');
    }

    if (!['error', 'rolled_back', 'completed'].includes(simulation.status)) {
      throw new Error('Cannot retry simulation in current status');
    }

    simulation.status = 'pending_validation';
    simulation.progress = 0;
    simulation.currentStep = undefined;
    simulation.errorMessage = undefined;
    simulation.startedAt = undefined;
    simulation.completedAt = undefined;
    simulation.updatedAt = new Date().toISOString();

    const resultIndex = db.data.simulationResults.findIndex(
      (r) => r.simulationId === simulationId
    );
    if (resultIndex !== -1) {
      db.data.simulationResults.splice(resultIndex, 1);
    }

    await db.write();

    logger.info(`Simulation ${simulationId} retried by user ${userId}`);

    await felEngine.startSimulation(simulationId);

    return simulation;
  }

  private async pushToBeamTimeSystem(simulationId: string): Promise<void> {
    logger.info(`Pushing simulation ${simulationId} to photon science beam time allocation system`);

    setTimeout(() => {
      logger.info(`Simulation ${simulationId} successfully pushed to beam time system`);
    }, 1000);
  }

  async getApprovals(simulationId: string): Promise<Approval[]> {
    await db.read();
    return db.data.approvals.filter((a) => a.simulationId === simulationId);
  }

  async getPendingApprovals(role: string): Promise<Simulation[]> {
    await db.read();

    let statusFilter: SimulationStatus[] = [];

    if (role === 'accelerator_physicist') {
      statusFilter = ['awaiting_beam_approval'];
    } else if (role === 'experiment_lead') {
      statusFilter = ['awaiting_radiation_approval'];
    } else if (role === 'chief_scientist' || role === 'admin') {
      statusFilter = ['awaiting_beam_approval', 'awaiting_radiation_approval'];
    }

    return db.data.simulations.filter((s) => statusFilter.includes(s.status));
  }
}

export const workflowEngine = new WorkflowEngine();
export default workflowEngine;

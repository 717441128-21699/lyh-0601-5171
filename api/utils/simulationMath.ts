import * as math from 'mathjs';
import type {
  ElectronBeamParams,
  UndulatorParams,
  AdvancedParams,
  DataPoint,
  PhaseSpacePoint,
  RadiationFieldPoint,
} from '../../shared/index.js';

export const calculatePierceParameter = (
  electronDensity: number,
  gamma: number,
  undulatorPeriod: number,
  undulatorParameter: number
): number => {
  const classicalRadius = 2.8179403262e-15;
  const k = undulatorParameter;
  const lambda_u = undulatorPeriod * 1e-3;

  const rho =
    math.pow(
      (classicalRadius * electronDensity * math.pow(k, 2) * math.pow(lambda_u, 2)) /
        (4 * math.pi * math.pow(gamma, 3)),
      1 / 3
    ) as number;

  return rho;
};

export const calculateGainLength = (
  pierceParameter: number,
  undulatorPeriod: number,
  undulatorParameter: number
): number => {
  const lambda_u = undulatorPeriod * 1e-3;
  const k = undulatorParameter;
  const gainLength = (lambda_u / (4 * math.pi * math.sqrt(3) * pierceParameter)) * math.sqrt(1 + k * k / 2);
  return gainLength;
};

export const calculateSaturationLength = (
  gainLength: number,
  pierceParameter: number
): number => {
  const saturationExponent = 1 / pierceParameter;
  return gainLength * Math.log(saturationExponent);
};

export const calculateSaturationPower = (
  beamPower: number,
  pierceParameter: number
): number => {
  return beamPower * pierceParameter * 0.5;
};

export const calculateUndulatorParameter = (
  peakField: number,
  periodLength: number
): number => {
  const k = 0.934 * peakField * periodLength;
  return k;
};

export const calculateRadiationWavelength = (
  undulatorPeriod: number,
  undulatorParameter: number,
  gamma: number
): number => {
  const lambda_u = undulatorPeriod * 1e-3;
  const k = undulatorParameter;
  const lambda_r = (lambda_u / (2 * gamma * gamma)) * (1 + (k * k) / 2);
  return lambda_r * 1e9;
};

export const generatePowerTimeSeries = (
  params: {
    saturationLength: number;
    totalLength: number;
    saturationPower: number;
    gainLength: number;
  },
  noiseLevel: number = 0.02
): DataPoint[] => {
  const { saturationLength, totalLength, saturationPower, gainLength } = params;
  const points: DataPoint[] = [];
  const step = totalLength / 100;

  for (let z = 0; z <= totalLength; z += step) {
    let power: number;
    if (z < saturationLength) {
      power = saturationPower * Math.exp(z / gainLength - 1);
    } else {
      const oscillation = Math.sin((z - saturationLength) * 5) * 0.1;
      power = saturationPower * (1 + oscillation);
    }

    const noise = (Math.random() - 0.5) * 2 * noiseLevel * power;
    points.push({
      x: parseFloat(z.toFixed(2)),
      y: Math.max(0, parseFloat(power.toFixed(4))),
    });
  }

  return points;
};

export const generateSpectrumData = (
  centralWavelength: number,
  bandwidth: number,
  peakIntensity: number
): DataPoint[] => {
  const points: DataPoint[] = [];
  const range = bandwidth * 3;
  const start = centralWavelength * (1 - range / 100);
  const end = centralWavelength * (1 + range / 100);
  const step = (end - start) / 200;

  for (let wl = start; wl <= end; wl += step) {
    const delta = (wl - centralWavelength) / (centralWavelength * (bandwidth / 100));
    const intensity = peakIntensity * Math.exp(-delta * delta * Math.log(2));
    points.push({
      x: parseFloat(wl.toFixed(4)),
      y: parseFloat(intensity.toFixed(4)),
    });
  }

  return points;
};

export const generatePhaseSpaceData = (
  beamParams: ElectronBeamParams,
  undulatorParams: UndulatorParams,
  particleCount: number = 500
): PhaseSpacePoint[] => {
  const points: PhaseSpacePoint[] = [];
  const sigmaE = beamParams.energySpread / 100;
  const sigmaZ = beamParams.bunchLength * 1e-6;
  const totalLength = undulatorParams.segments * undulatorParams.segmentLength;

  for (let i = 0; i < particleCount; i++) {
    const u1 = Math.random();
    const u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * sigmaZ;
    const u3 = Math.random();
    const u4 = Math.random();
    const energyOffset = Math.sqrt(-2 * Math.log(u3)) * Math.cos(2 * Math.PI * u4) * sigmaE;

    const energy = beamParams.energy * (1 + energyOffset);
    const zPos = ((z + sigmaZ) / (2 * sigmaZ)) * totalLength;

    points.push({
      z: parseFloat(zPos.toFixed(3)),
      energy: parseFloat(energy.toFixed(2)),
      weight: 1.0,
    });
  }

  return points.sort((a, b) => a.z - b.z);
};

export const generateRadiationFieldData = (
  params: AdvancedParams,
  saturationPower: number
): RadiationFieldPoint[] => {
  const points: RadiationFieldPoint[] = [];
  const { gridSizeX, gridSizeY, gridSizeZ } = params;
  const waist = 1e-3;

  for (let i = 0; i < gridSizeX; i += Math.max(1, Math.floor(gridSizeX / 20))) {
    for (let j = 0; j < gridSizeY; j += Math.max(1, Math.floor(gridSizeY / 20))) {
      for (let k = 0; k < gridSizeZ; k += Math.max(1, Math.floor(gridSizeZ / 20))) {
        const x = (i / gridSizeX - 0.5) * 4 * waist;
        const y = (j / gridSizeY - 0.5) * 4 * waist;
        const z = (k / gridSizeZ) * 10;

        const r2 = x * x + y * y;
        const amplitude = Math.sqrt(saturationPower) * Math.exp(-r2 / (2 * waist * waist));
        const phase = (2 * Math.PI * z) / 1e-9;

        points.push({
          x: parseFloat((x * 1e6).toFixed(2)),
          y: parseFloat((y * 1e6).toFixed(2)),
          z: parseFloat(z.toFixed(3)),
          amplitude: parseFloat(amplitude.toFixed(4)),
          phase: parseFloat(phase.toFixed(4)),
        });
      }
    }
  }

  return points;
};

export const validateSimulationParams = (
  electronBeam: ElectronBeamParams,
  undulator: UndulatorParams,
  advanced: AdvancedParams
): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (electronBeam.energy < 50 || electronBeam.energy > 10000) {
    errors.push('电子束能量应在50-10000 MeV范围内，当前值：' + electronBeam.energy + ' MeV');
  }
  if (electronBeam.energySpread < 0.0001 || electronBeam.energySpread > 10) {
    errors.push('能量散度应在0.0001-10%范围内，当前值：' + electronBeam.energySpread + '%');
  }
  if (electronBeam.emittanceX < 1e-7 || electronBeam.emittanceX > 100) {
    errors.push('水平发射度应在1e-7-100 mm·mrad范围内，当前值：' + electronBeam.emittanceX + ' mm·mrad');
  }
  if (electronBeam.emittanceY < 1e-7 || electronBeam.emittanceY > 100) {
    errors.push('垂直发射度应在1e-7-100 mm·mrad范围内，当前值：' + electronBeam.emittanceY + ' mm·mrad');
  }
  if (electronBeam.bunchLength < 1e-7 || electronBeam.bunchLength > 10000) {
    errors.push('束团长度应在1e-7-10000 μm范围内，当前值：' + electronBeam.bunchLength + ' μm');
  }
  if (electronBeam.peakCurrent < 1 || electronBeam.peakCurrent > 100000) {
    errors.push('峰值电流应在1-100000 A范围内，当前值：' + electronBeam.peakCurrent + ' A');
  }
  if (undulator.periodLength < 0.001 || undulator.periodLength > 500) {
    errors.push('波荡器周期长度应在0.001-500 mm范围内，当前值：' + undulator.periodLength + ' mm');
  }
  if (undulator.peakField < 0.01 || undulator.peakField > 15) {
    errors.push('峰值磁场强度应在0.01-15 T范围内，当前值：' + undulator.peakField + ' T');
  }
  if (undulator.segments < 1 || undulator.segments > 100) {
    errors.push('波荡器分段数应在1-100范围内，当前值：' + undulator.segments);
  }
  if (undulator.segmentLength < 0.1 || undulator.segmentLength > 20) {
    errors.push('单段长度应在0.1-20 m范围内，当前值：' + undulator.segmentLength + ' m');
  }
  if (advanced.timeSteps < 10 || advanced.timeSteps > 100000) {
    errors.push('时间步数应在10-100000范围内，当前值：' + advanced.timeSteps);
  }
  if (advanced.particleCount < 100 || advanced.particleCount > 1000000) {
    errors.push('宏粒子数应在100-1000000范围内，当前值：' + advanced.particleCount);
  }
  if (advanced.gridSizeX < 2 || advanced.gridSizeX > 512) {
    errors.push('网格大小X应在2-512范围内，当前值：' + advanced.gridSizeX);
  }
  if (advanced.gridSizeY < 2 || advanced.gridSizeY > 512) {
    errors.push('网格大小Y应在2-512范围内，当前值：' + advanced.gridSizeY);
  }
  if (advanced.gridSizeZ < 2 || advanced.gridSizeZ > 2048) {
    errors.push('网格大小Z应在2-2048范围内，当前值：' + advanced.gridSizeZ);
  }
  if (advanced.radiationWavelength <= 0 || advanced.radiationWavelength > 10000) {
    errors.push('辐射波长应在0-10000 nm范围内，当前值：' + advanced.radiationWavelength + ' nm');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

type Lamp = readonly [x: number, y: number, z: number];

export interface TrafficModel {
  id: string;
  name: string;
  modelPath: string;
  length: number;
  width: number;
  height: number;
  headlights: Lamp;
  taillights: Lamp;
}

export const TRAFFIC_CARS: readonly TrafficModel[] = [];
const vehicleBounds: TrafficModel = {
  id: 'traffic', name: '', modelPath: '', length: 4.62, width: 1.82, height: 1.49,
  headlights: [0, 0, 0], taillights: [0, 0, 0],
};

export function trafficModelAt(_index: number): TrafficModel {
  return vehicleBounds;
}

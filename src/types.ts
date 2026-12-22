export type PlotBlock = 'PREMIUM' | 'A-BLOCK' | 'B-BLOCK' | 'C-BLOCK';
export type PlotStatus = 'available' | 'booked' | 'sold';
export type PlotFacing = 'North' | 'South' | 'East' | 'West';
export type ViewMode = 'aerial' | 'top' | 'entrance';
export type LightingMode = 'day' | 'evening';
export type ColorMode = 'status' | 'block';
export type GraphicsMode = 'auto' | 'low' | 'high';

export interface Point2D {
  x: number;
  z: number;
}

export interface PlotDefinition {
  id: number;
  block: PlotBlock;
  defaultStatus: PlotStatus;
  facing: PlotFacing;
  roadWidthFt: number;
  secondaryRoadWidthFt?: number;
  isCorner: boolean;
  isMainRoad: boolean;
  /** 2D footprint vertices in feet (clockwise or counter-clockwise, X=East, Z=South) */
  polygon: Point2D[];
  /** Human-readable brochure dimensions string, e.g. "20' × 40'" */
  dimensions: string;
  /** Computed or brochure area in sq.ft */
  areaSqFt: number;
  /** Optional note from brochure (e.g., "Near Park 1", "40ft Main Road") */
  highlight?: string;
}

export interface RoadSegment {
  id: string;
  label?: string;
  labelAngle?: number;
  widthFt: number;
  polygon: Point2D[];
  centerLine?: [Point2D, Point2D];
  dashLabelPos?: Point2D;
}

export interface ZoneArea {
  id: string;
  label: string;
  sublabel?: string;
  kind: 'park' | 'owners' | 'tangedco' | 'localbody' | 'buffer';
  polygon: Point2D[];
}

export interface PlotEnriched extends PlotDefinition {
  status: PlotStatus;
  ratePerSqFt: number;
  totalPrice: number;
  areaCents: number;
}

export interface LeadRecord {
  id: string;
  createdAt: string;
  plotId: number | null;
  name: string;
  phone: string;
  email?: string;
  note: string;
}

export interface BlockRates {
  PREMIUM: number;
  'A-BLOCK': number;
  'B-BLOCK': number;
  'C-BLOCK': number;
}

export interface LocationCategory {
  id: string;
  title: string;
  icon: 'highway' | 'hospital' | 'school' | 'college' | 'rail' | 'bus' | 'airport';
  items: {
    name: string;
    distance: string;
    duration: string;
    lat: number;
    lng: number;
  }[];
}

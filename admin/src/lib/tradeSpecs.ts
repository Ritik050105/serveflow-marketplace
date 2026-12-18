export type TradeCategoryKey =
  | 'Home Cleaning'
  | 'Plumbing'
  | 'Electrician'
  | 'AC Repair'
  | 'Carpentry';

export interface TradeOperationalSpec {
  key: TradeCategoryKey;
  num: string;
  tagline: string;
  roomZone: string;
  zoneMeshName: string;
  arrivalSla: string;
  dispatchTarget: string;
  warrantyDays: number;
  warrantyLabel: string;
  priceRange: string;
  typicalDuration: string;
  whatsIncluded: string[];
  homeownerPrep: string[];
  warrantyCoverage: string;
}

export const TRADE_SPECS_ORDER: TradeCategoryKey[] = [
  'Home Cleaning',
  'Plumbing',
  'Electrician',
  'AC Repair',
  'Carpentry',
];

export const TRADE_SPECS_BY_KEY: Record<TradeCategoryKey, TradeOperationalSpec> = {
  'Home Cleaning': {
    key: 'Home Cleaning',
    num: '01',
    tagline: 'Deep & Upholstery Care',
    roomZone: 'Living Lounge & Wet Zones',
    zoneMeshName: 'Zone_Cleaning',
    arrivalSla: '2-hr window · Same/Next-day',
    dispatchTarget: '< 45 min confirmation',
    warrantyDays: 7,
    warrantyLabel: '7-Day Re-Clean Guarantee',
    priceRange: '$45 – $149',
    typicalDuration: '60 – 180 min',
    whatsIncluded: [
      'HEPA vacuuming & microfiber sanitization across living areas and bedrooms',
      'Non-acidic kitchen degreasing, sink descaling, and bathroom tile scrubbing',
      'High-touch switchboard, door handle, sill, and skirting board detailing',
      'Post-clean room-by-room walkthrough sign-off before job closure',
    ],
    homeownerPrep: [
      'Clear loose floor items, clothes, and fragile tabletop decor prior to arrival',
      'Secure pets in a separate room during vacuum and wet-mop cycles',
      'Ensure running water and electrical outlet access for extraction equipment',
    ],
    warrantyCoverage:
      'Covers any missed surface or streaking reported within 7 days of completion with a complimentary re-clean dispatch; excludes permanent hard-water etching or structural stain damage.',
  },
  Plumbing: {
    key: 'Plumbing',
    num: '02',
    tagline: 'Leaks, Drains & Fixtures',
    roomZone: 'Bath, Kitchen & Utility Lines',
    zoneMeshName: 'Zone_Plumbing',
    arrivalSla: '2-hr priority window',
    dispatchTarget: '< 45 min confirmation',
    warrantyDays: 30,
    warrantyLabel: '30-Day Seal & Joint Warranty',
    priceRange: '$35 – $129',
    typicalDuration: '45 – 90 min',
    whatsIncluded: [
      'Isolation valve check and pressure-line diagnostic before disassembly',
      'Mechanical auger/hydro-flush unclogging or precision cartridge/washer swap',
      'Multi-point PTFE sealing and 15-minute wet pressure-drop leak test',
      'Trap reassembly, dry-wipe cleanup, and old hardware disposal bagging',
    ],
    homeownerPrep: [
      'Clear cleaning bottles and buckets from under the sink or vanity cabinet',
      'Confirm access to the apartment/floor main water shutoff valve',
      'Avoid pouring chemical drain openers within 12 hours prior to visit',
    ],
    warrantyCoverage:
      'Covers workmanship leaks, loose compression joints, and re-clogging on the serviced trap within 30 days; excludes concealed in-wall slab pipes or third-party fixture manufacturing defects.',
  },
  Electrician: {
    key: 'Electrician',
    num: '03',
    tagline: 'Wiring, Fans & Panels',
    roomZone: 'Breakers, Fixtures & Circuits',
    zoneMeshName: 'Zone_Electrical',
    arrivalSla: '2-hr guarded window · Same-day',
    dispatchTarget: '< 45 min confirmation',
    warrantyDays: 45,
    warrantyLabel: '45-Day Circuit & Load Warranty',
    priceRange: '$29 – $139',
    typicalDuration: '45 – 120 min',
    whatsIncluded: [
      'Main MCB isolation and non-contact live-voltage safety verification',
      'Earth continuity, polarity, and circuit ampere-load check via multimeter',
      'Torque-calibrated terminal fastening, laser-leveled mount, and faceplate trim',
      'Full load & RCCB/MCB trip-test verification after restoration',
    ],
    homeownerPrep: [
      'Identify the main distribution board (DB/breaker panel) location for quick isolation',
      'Unbox replacement fans, lights, or specialty dimmers if customer-supplied',
      'Note rooms sharing the affected circuit that may experience brief power-off',
    ],
    warrantyCoverage:
      'Covers terminal connections, mounting security, and fixture wiring workmanship for 45 days; excludes pre-existing concealed conduit faults or external utility surges.',
  },
  'AC Repair': {
    key: 'AC Repair',
    num: '04',
    tagline: 'Foam-Jet & Gas Service',
    roomZone: 'Indoor Split & Condenser Balcony',
    zoneMeshName: 'Zone_AC',
    arrivalSla: '2-hr seasonal window',
    dispatchTarget: '< 45 min confirmation',
    warrantyDays: 60,
    warrantyLabel: '60-Day Cooling & Gas Warranty',
    priceRange: '$49 – $169',
    typicalDuration: '60 – 120 min',
    whatsIncluded: [
      'Pre-service intake/return grille delta-T thermal and airflow baseline',
      'Waterproof service-jacket foam-jet wash of evaporator coils, fins, and blower',
      'Condensate drain-line pressure flush and outdoor condenser coil rinse',
      'Nitrogen pressure leak check, refrigerant top-up check, and amp draw log',
    ],
    homeownerPrep: [
      'Clear 4 ft of floor space directly below the indoor split unit for ladder setup',
      'Ensure safe balcony or utility terrace access to the outdoor condenser unit',
      'Keep a bucket or nearby floor drain accessible for clean wash-water runoff',
    ],
    warrantyCoverage:
      'Covers cooling performance, drain-line leakage, and flare-joint gas retention on serviced seals for 60 days; excludes pre-existing compressor failure or corroded coil pinholes.',
  },
  Carpentry: {
    key: 'Carpentry',
    num: '05',
    tagline: 'Doors, Cabinets & Joinery',
    roomZone: 'Custom Cabinetry & Joinery Bay',
    zoneMeshName: 'Zone_Carpentry',
    arrivalSla: '2-hr scheduled window · Next-day',
    dispatchTarget: '< 60 min confirmation',
    warrantyDays: 30,
    warrantyLabel: '30-Day Alignment & Fit Warranty',
    priceRange: '$45 – $155',
    typicalDuration: '60 – 150 min',
    whatsIncluded: [
      'Plumb, level, and hinge-bore inspection across doors, drawers, and carcasses',
      'Precision hardware fitment (soft-close hinges, channels, deadbolts, and anchors)',
      'Edge-band trimming, fastener countersinking, and HEPA sawdust extraction',
      'Multi-cycle latch, glide-rail, and gap-tolerance calibration test',
    ],
    homeownerPrep: [
      'Empty the target drawers, wardrobe shelves, or cabinet doors needing realignment',
      'Clear a flat work surface nearby for miter/drill prep and hardware layout',
      'Keep custom handles or locks accessible if supplying specialty finishes',
    ],
    warrantyCoverage:
      'Covers hinge tension, drawer-channel alignment, and anchor stability for 30 days; excludes severe moisture swelling in unsealed particleboard or structural frame warping.',
  },
};

export function getTradeOperationalSpec(category: string): TradeOperationalSpec {
  const normalized = category.trim().toLowerCase();
  if (normalized.includes('clean')) return TRADE_SPECS_BY_KEY['Home Cleaning'];
  if (normalized.includes('plumb')) return TRADE_SPECS_BY_KEY.Plumbing;
  if (normalized.includes('electr')) return TRADE_SPECS_BY_KEY.Electrician;
  if (normalized.includes('ac') || normalized.includes('appliance') || normalized.includes('hvac')) {
    return TRADE_SPECS_BY_KEY['AC Repair'];
  }
  if (normalized.includes('carpent') || normalized.includes('wood')) {
    return TRADE_SPECS_BY_KEY.Carpentry;
  }
  return TRADE_SPECS_BY_KEY['Home Cleaning'];
}

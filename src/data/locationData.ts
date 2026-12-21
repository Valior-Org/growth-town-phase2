import type { LocationCategory } from '../types';

export const PROJECT_INFO = {
  brandName: 'Growth Town',
  phase: 'Phase 2',
  tagline: 'Premium Plots for Brighter Tomorrow',
  tamilTagline: 'உங்கள் கனவு மனை · உங்கள் முன்னேற்றத்தின் அடித்தளம்',
  locationShort: 'Near Padalam Junction, Chengalpattu',
  locationFull: 'Padalam Junction, GST Road (NH-32), Chengalpattu District, Tamil Nadu 603308',
  dtcpNumber: 'DTCP Approved · 248/206',
  reraStatus: 'RERA Registered',
  /** Replace with Growth Town promoter WhatsApp number before publishing */
  whatsappNumber: '919876543210',
  phoneDisplay: '+91 98765 43210',
  defaultRates: {
    PREMIUM: 2590,
    'A-BLOCK': 2490,
    'B-BLOCK': 2390,
    'C-BLOCK': 2290,
  },
};

export const AMENITIES = [
  {
    id: 'road',
    title: 'Black Top Road',
    detail: '40 ft, 33 ft & 24 ft wide tar-topped avenues with kerbs',
    icon: 'road',
  },
  {
    id: 'security',
    title: 'Round the Clock Security',
    detail: 'Gated entrance arch with 24/7 security cabin',
    icon: 'shield',
  },
  {
    id: 'solar',
    title: 'Solar Street Lights',
    detail: 'Energy-efficient solar LED lighting across every lane',
    icon: 'sun',
  },
  {
    id: 'park',
    title: 'Beautiful Park',
    detail: 'Two dedicated green parks (Park 1 & Park 2) with walkways',
    icon: 'trees',
  },
  {
    id: 'landscaping',
    title: 'Aesthetic Landscaping',
    detail: 'Avenue plantations, flowering shrubs & green buffer strip',
    icon: 'flower',
  },
  {
    id: 'wall',
    title: 'Compound Wall',
    detail: 'Full-perimeter solid compound wall securing the layout',
    icon: 'wall',
  },
  {
    id: 'water',
    title: 'Quality Ground Water',
    detail: 'Sweet potable groundwater table at comfortable depth',
    icon: 'droplets',
  },
] as const;

export const LOCATION_CATEGORIES: LocationCategory[] = [
  {
    id: 'highway',
    title: 'Highway',
    icon: 'highway',
    items: [
      {
        name: 'GST Road / NH-32 (Padalam Junction)',
        distance: '2.8 km',
        duration: '5 min',
        lat: 12.605424,
        lng: 79.921098,
      },
      {
        name: 'Padalam – Cheyyur / Vedanthangal Link Road',
        distance: '0.6 km',
        duration: '2 min',
        lat: 12.603043,
        lng: 79.935965,
      },
    ],
  },
  {
    id: 'hospital',
    title: 'Hospital',
    icon: 'hospital',
    items: [
      {
        name: 'Mother Care Hospital, Kolambakkam',
        distance: '3.8 km',
        duration: '7 min',
        lat: 12.5925,
        lng: 79.9486,
      },
      {
        name: 'Karpaga Vinayaga Hospital, GST Road',
        distance: '4.2 km',
        duration: '8 min',
        lat: 12.5761,
        lng: 79.9142,
      },
      {
        name: 'Chengalpattu Medical College Hospital',
        distance: '14 km',
        duration: '20 min',
        lat: 12.6819,
        lng: 79.9888,
      },
    ],
  },
  {
    id: 'school',
    title: 'School',
    icon: 'school',
    items: [
      {
        name: 'MCSM Higher Secondary School, Padalam',
        distance: '1.2 km',
        duration: '4 min',
        lat: 12.604,
        lng: 79.926,
      },
      {
        name: 'Govt. High School, Bukkathurai',
        distance: '3.5 km',
        duration: '7 min',
        lat: 12.587,
        lng: 79.903,
      },
    ],
  },
  {
    id: 'college',
    title: 'College',
    icon: 'college',
    items: [
      {
        name: 'Karpaga Vinayaga College of Engineering & Technology',
        distance: '3.8 km',
        duration: '7 min',
        lat: 12.5754,
        lng: 79.9136,
      },
      {
        name: 'Karpaga Vinayaga Institute of Medical & Dental Sciences',
        distance: '4.2 km',
        duration: '8 min',
        lat: 12.5765,
        lng: 79.9145,
      },
      {
        name: "Vidhya Sagar Women's College, Chengalpattu",
        distance: '7.6 km',
        duration: '12 min',
        lat: 12.641,
        lng: 79.961,
      },
    ],
  },
  {
    id: 'rail',
    title: 'Railway station',
    icon: 'rail',
    items: [
      {
        name: 'Padalam Railway Station (PTM)',
        distance: '0.8 km',
        duration: '3 min',
        lat: 12.6009,
        lng: 79.9242,
      },
      {
        name: 'Ottivakkam Railway Station (OV)',
        distance: '5.3 km',
        duration: '10 min',
        lat: 12.6333,
        lng: 79.9462,
      },
      {
        name: 'Chengalpattu Junction (CGL)',
        distance: '15 km',
        duration: '22 min',
        lat: 12.6936,
        lng: 79.9806,
      },
    ],
  },
  {
    id: 'bus',
    title: 'Bus stand',
    icon: 'bus',
    items: [
      {
        name: 'Padalam Junction Bus Stop (24/7 Services)',
        distance: '0.6 km',
        duration: '2 min',
        lat: 12.605424,
        lng: 79.921098,
      },
      {
        name: 'Madurantakam Bus Stand',
        distance: '11 km',
        duration: '16 min',
        lat: 12.5096,
        lng: 79.8866,
      },
      {
        name: 'Chengalpattu New Bus Stand',
        distance: '16 km',
        duration: '24 min',
        lat: 12.6838,
        lng: 79.9814,
      },
    ],
  },
  {
    id: 'airport',
    title: 'Airport',
    icon: 'airport',
    items: [
      {
        name: 'Chennai International Airport (MAA)',
        distance: '54 km',
        duration: '1 h 5 min',
        lat: 12.9941,
        lng: 80.1709,
      },
    ],
  },
];

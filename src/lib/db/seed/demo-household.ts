/**
 * Content of the opt-in demo household (decision 6): Daniel Ludwig's six pets,
 * 40 vaccinations, 30 clinical notes, 24 visits across two clinics and 60
 * journal entries spread over the last 90 days.
 *
 * Content only. The row ids come from the frozen lists in
 * `src/lib/rules/demo-ownership.ts` in the same order (pets → doses → notes →
 * visits → journal), so every row keeps a literal `demo-*` id and `createdAt`
 * stays strictly increasing in seed order. `buildDemoHousehold` throws if the
 * plan and the id lists ever disagree — a silent short seed would break the
 * `createdAt` contract instead of failing loudly.
 *
 * Dates are relative to the seed day so the demo never looks stale.
 */
import { addDays, addMonths } from '@/lib/rules/calendar'
import {
  demoAppointmentIds,
  demoHealthRecordIds,
  demoJournalEntryIds,
  demoPetIds,
  demoVaccinationIds,
} from '@/lib/rules/demo-ownership'
import type {
  Appointment,
  AppointmentStatus,
  DateKey,
  HealthRecord,
  IsoInstant,
  JournalEntry,
  JournalKind,
  Pet,
  PetSex,
  Vaccination,
} from '@/lib/rules/types'

import { OWNER_ID } from '../repositories/household-status'
import {
  appointmentSchema,
  healthRecordSchema,
  journalEntrySchema,
  parseRow,
  petSchema,
  vaccinationSchema,
} from '../schema'
import { VACCINE_TYPE_IDS } from './catalog'

/** The two clinics the household visits (free text on the visit, no entity). */
const PAWS = 'Paws & Claws Veterinary Clinic'
const RIVERSIDE = 'Riverside Animal Hospital'

const DR_CRUZ = 'Dr. Ana Cruz'
const DR_BELL = 'Dr. Marcus Bell'
const DR_RAMAN = 'Dr. Priya Raman'

export interface DemoHouseholdRows {
  pets: Pet[]
  vaccinations: Vaccination[]
  healthRecords: HealthRecord[]
  appointments: Appointment[]
  journal: JournalEntry[]
}

export interface DemoHouseholdContext {
  /** The seed day, as the calendar rule sees it. */
  today: DateKey
  /** The seed instant (every `updatedAt` on a mutable row). */
  seedIso: IsoInstant
  /** The next strictly increasing `createdAt`, in seed order. */
  createdAt: () => IsoInstant
}

/** Local fixed-clock instant for a date-only value (the demo reads like a day). */
function atLocal(day: DateKey, hour: number, minute: number): IsoInstant {
  const year = Number(day.slice(0, 4))
  const month = Number(day.slice(5, 7))
  const date = Number(day.slice(8, 10))
  return new Date(year, month - 1, date, hour, minute, 0, 0).toISOString()
}

/** One literal id per row, in seed order; throws if the plan outgrows the list. */
function idCursor(ids: readonly string[], label: string): () => string {
  let index = 0
  return () => {
    const id = ids[index]
    if (id === undefined) {
      throw new Error(`The demo ${label} plan has more rows than the frozen id list`)
    }
    index += 1
    return id
  }
}

function assertRowCount(label: string, planned: number, expected: number): void {
  if (planned !== expected) {
    throw new Error(`The demo ${label} plan produced ${planned} rows, expected ${expected}`)
  }
}

function petAt(pets: readonly Pet[], index: number): Pet {
  const pet = pets[index]
  if (pet === undefined) {
    throw new Error(`The demo household plan references pet #${index + 1}, which does not exist`)
  }
  return pet
}

interface DemoPetSpec {
  name: string
  species: string
  breed: string
  sex: PetSex
  /** Age at the seed day; a distinct birthday per pet. */
  ageMonths: number
  weightKg: number
  microchip: string | null
}

const DEMO_PETS: readonly DemoPetSpec[] = [
  {
    name: 'Bella',
    species: 'Dog',
    breed: 'Golden Retriever mix',
    sex: 'female',
    ageMonths: 62,
    weightKg: 12.4,
    microchip: '900215004123456',
  },
  {
    name: 'Miso',
    species: 'Cat',
    breed: 'Domestic shorthair',
    sex: 'male',
    ageMonths: 40,
    weightKg: 4.2,
    microchip: null,
  },
  {
    name: 'Coco',
    species: 'Dog',
    breed: 'Border Collie',
    sex: 'male',
    ageMonths: 18,
    weightKg: 8.1,
    microchip: '900215004123470',
  },
  {
    name: 'Nala',
    species: 'Cat',
    breed: 'Maine Coon',
    sex: 'female',
    ageMonths: 75,
    weightKg: 6.3,
    microchip: '900215004123488',
  },
  {
    name: 'Pepper',
    species: 'Rabbit',
    breed: 'Holland Lop',
    sex: 'female',
    ageMonths: 30,
    weightKg: 1.9,
    microchip: null,
  },
  {
    name: 'Juniper',
    species: 'Rabbit',
    breed: 'Mini Rex',
    sex: 'male',
    ageMonths: 24,
    weightKg: 2.05,
    microchip: null,
  },
]

interface DemoDoseSpec {
  vaccineTypeId: string | null
  vaccineName: string
  /** Days before the seed day the dose was given. */
  givenDaysAgo: number
  /** Days from the seed day the next dose is due; null means not tracked. */
  dueInDays: number | null
  vetName: string
}

/** A catalog dose: the key/name pair stays consistent with `catalog-data.ts`. */
function dose(
  type: keyof typeof VACCINE_TYPE_IDS,
  vaccineName: string,
  givenDaysAgo: number,
  dueInDays: number | null,
  vetName: string,
): DemoDoseSpec {
  return { vaccineTypeId: VACCINE_TYPE_IDS[type], vaccineName, givenDaysAgo, dueInDays, vetName }
}

/**
 * Bella: 2× rabies and 2× DHPP history (the older dose is superseded), current
 * rabies overdue by 5 days, the rest up to date.
 */
const BELLA_DOSES: readonly DemoDoseSpec[] = [
  dose('rabies', 'Rabies', 760, -400, DR_CRUZ),
  dose('dhpp', 'DHPP', 730, -370, DR_CRUZ),
  dose('dhpp', 'DHPP', 210, 155, DR_BELL),
  dose('rabies', 'Rabies', 370, -5, DR_BELL),
  dose('leptospirosis', 'Leptospirosis', 200, 165, DR_BELL),
  dose('bordetella', 'Bordetella', 200, 165, DR_BELL),
  dose('deworming', 'Deworming', 180, -90, DR_CRUZ),
  dose('deworming', 'Deworming', 45, 45, DR_CRUZ),
]

/** Miso: FeLV due in 10 days; FVRCP/FeLV each carry a superseded older dose. */
const MISO_DOSES: readonly DemoDoseSpec[] = [
  dose('fvrcp', 'FVRCP', 730, -365, DR_CRUZ),
  dose('felv', 'FeLV', 700, -335, DR_CRUZ),
  dose('fvrcp', 'FVRCP', 300, 65, DR_BELL),
  dose('felv', 'FeLV', 355, 10, DR_BELL),
  dose('rabies', 'Rabies', 500, 230, DR_RAMAN),
  dose('deworming', 'Deworming', 200, -110, DR_RAMAN),
  dose('deworming', 'Deworming', 20, 70, DR_RAMAN),
]

/** Coco: rabies due in 18 days; the puppy series left superseded history. */
const COCO_DOSES: readonly DemoDoseSpec[] = [
  dose('rabies', 'Rabies', 340, 18, DR_BELL),
  dose('dhpp', 'DHPP', 700, -340, DR_CRUZ),
  dose('dhpp', 'DHPP', 190, 175, DR_BELL),
  dose('leptospirosis', 'Leptospirosis', 190, 175, DR_BELL),
  dose('bordetella', 'Bordetella', 60, 305, DR_RAMAN),
  dose('deworming', 'Deworming', 120, -30, DR_CRUZ),
  dose('deworming', 'Deworming', 30, 60, DR_RAMAN),
]

/** Nala: FVRCP overdue by 12 days (the senior cat), rest up to date. */
const NALA_DOSES: readonly DemoDoseSpec[] = [
  dose('fvrcp', 'FVRCP', 740, -375, DR_CRUZ),
  dose('fvrcp', 'FVRCP', 377, -12, DR_RAMAN),
  dose('felv', 'FeLV', 700, -335, DR_CRUZ),
  dose('felv', 'FeLV', 250, 115, DR_RAMAN),
  dose('rabies', 'Rabies', 200, 165, DR_RAMAN),
  dose('deworming', 'Deworming', 300, -210, DR_CRUZ),
  dose('deworming', 'Deworming', 30, 60, DR_RAMAN),
]

/**
 * Pepper: rabbit vaccines are not in the dog/cat catalog, so they keep a free
 * text name with no type — the "newest dose wins" rule falls back to the
 * normalised name exactly as it would for historical rows. RHDV2 is due in 25
 * days and carries two superseded doses.
 */
const PEPPER_DOSES: readonly DemoDoseSpec[] = [
  {
    vaccineTypeId: null,
    vaccineName: 'RHDV2',
    givenDaysAgo: 1095,
    dueInDays: -730,
    vetName: DR_BELL,
  },
  {
    vaccineTypeId: null,
    vaccineName: 'RHDV2',
    givenDaysAgo: 730,
    dueInDays: -365,
    vetName: DR_BELL,
  },
  { vaccineTypeId: null, vaccineName: 'RHDV2', givenDaysAgo: 340, dueInDays: 25, vetName: DR_BELL },
  {
    vaccineTypeId: null,
    vaccineName: 'Myxomatosis',
    givenDaysAgo: 200,
    dueInDays: 165,
    vetName: DR_RAMAN,
  },
  dose('deworming', 'Deworming', 150, -60, DR_CRUZ),
  dose('deworming', 'Deworming', 30, 60, DR_CRUZ),
]

/** Juniper: the youngest rabbit, one superseded RHDV2 and one superseded deworming. */
const JUNIPER_DOSES: readonly DemoDoseSpec[] = [
  {
    vaccineTypeId: null,
    vaccineName: 'RHDV2',
    givenDaysAgo: 690,
    dueInDays: -325,
    vetName: DR_BELL,
  },
  { vaccineTypeId: null, vaccineName: 'RHDV2', givenDaysAgo: 330, dueInDays: 35, vetName: DR_BELL },
  {
    vaccineTypeId: null,
    vaccineName: 'Myxomatosis',
    givenDaysAgo: 330,
    dueInDays: 35,
    vetName: DR_RAMAN,
  },
  dose('deworming', 'Deworming', 135, -45, DR_RAMAN),
  dose('deworming', 'Deworming', 45, 45, DR_RAMAN),
]

const DEMO_DOSES: readonly (readonly DemoDoseSpec[])[] = [
  BELLA_DOSES,
  MISO_DOSES,
  COCO_DOSES,
  NALA_DOSES,
  PEPPER_DOSES,
  JUNIPER_DOSES,
]

interface DemoRecordSpec {
  recordedDaysAgo: number
  condition: string
  diagnosis: string | null
  treatment: string | null
  prescribedMedication: string | null
  vetName: string | null
}

/** Compact clinical-note literal: five per pet over the last 18 months. */
function note(
  recordedDaysAgo: number,
  condition: string,
  diagnosis: string | null,
  treatment: string | null,
  prescribedMedication: string | null,
  vetName: string | null,
): DemoRecordSpec {
  return { recordedDaysAgo, condition, diagnosis, treatment, prescribedMedication, vetName }
}

const BELLA_RECORDS: readonly DemoRecordSpec[] = [
  note(
    30,
    'Otitis externa (left ear)',
    'Bacterial ear infection',
    'Ear cleaning and antibiotic drops for 10 days',
    'Ofloxacin otic drops',
    DR_CRUZ,
  ),
  note(
    95,
    'Lameness (left hind)',
    'Soft-tissue strain',
    'Rest and anti-inflammatory for a week',
    'Meloxicam 1.5 mg/ml',
    DR_BELL,
  ),
  note(180, 'Annual wellness exam', null, 'None needed', null, DR_CRUZ),
  note(300, 'Dental tartar', 'Mild gingivitis', 'Scale and polish under sedation', null, DR_BELL),
  note(
    420,
    'Vomiting after a garbage raid',
    'Dietary indiscretion',
    'Bland diet for 48 hours',
    null,
    DR_CRUZ,
  ),
]

const MISO_RECORDS: readonly DemoRecordSpec[] = [
  note(
    45,
    'Sneezing and watery eyes',
    'Upper respiratory infection',
    'Isolate from the other cats and monitor',
    null,
    DR_RAMAN,
  ),
  note(110, 'Annual wellness exam', null, 'None needed', null, DR_CRUZ),
  note(200, 'Weight gain', 'Obesity, early', 'Measured portions and play sessions', null, DR_BELL),
  note(330, 'Dental tartar', 'Gingivitis', 'Dental cleaning under sedation', null, DR_BELL),
  note(
    470,
    'Ear mites',
    'Otodectes cynotis',
    'Otic treatment for three weeks',
    'Ivermectin otic',
    DR_CRUZ,
  ),
]

const COCO_RECORDS: readonly DemoRecordSpec[] = [
  note(
    25,
    'Torn pad (right front paw)',
    null,
    'Bandage and leash rest for five days',
    'Silver sulfadiazine cream',
    DR_BELL,
  ),
  note(105, 'Annual wellness exam', null, 'None needed', null, DR_CRUZ),
  note(
    160,
    'Cough after a kennel visit',
    'Kennel cough',
    'Rest, fluids and monitoring',
    null,
    DR_RAMAN,
  ),
  note(
    270,
    'Ticks found after a hike',
    'Tick infestation',
    'Tick removal and recheck',
    null,
    DR_CRUZ,
  ),
  note(390, 'Puppy check', null, 'None needed', null, DR_BELL),
]

const NALA_RECORDS: readonly DemoRecordSpec[] = [
  note(
    40,
    'Morning stiffness',
    'Osteoarthritis',
    'Joint support and weight control',
    'Glucosamine supplement',
    DR_RAMAN,
  ),
  note(130, 'Annual wellness exam', null, 'None needed', null, DR_CRUZ),
  note(220, 'Matted fur on the flank', 'Matting', 'Shave and groom', null, DR_RAMAN),
  note(
    340,
    'Raised thyroid value',
    'Hyperthyroidism suspected',
    'Recheck bloodwork in 3 months',
    null,
    DR_BELL,
  ),
  note(460, 'Dental tartar', 'Gingivitis', 'Scale and polish', null, DR_BELL),
]

const PEPPER_RECORDS: readonly DemoRecordSpec[] = [
  note(
    35,
    'Reduced appetite',
    'Gut slowdown',
    'Fluids and syringe feeding for two days',
    'Cisapride',
    DR_BELL,
  ),
  note(140, 'Nail overgrowth', null, 'Trimmed', null, DR_CRUZ),
  note(230, 'Sore hock', null, 'Soft bedding and a hock check', null, DR_RAMAN),
  note(350, 'Weight check', null, 'None needed', null, DR_CRUZ),
  note(500, 'Ear check', 'Ear wax build-up', 'Routine cleaning', null, DR_BELL),
]

const JUNIPER_RECORDS: readonly DemoRecordSpec[] = [
  note(50, 'Sneezing', 'Rhinitis', 'Steam and monitoring', null, DR_RAMAN),
  note(170, 'Annual wellness exam', null, 'None needed', null, DR_CRUZ),
  note(260, 'Dental overgrowth', 'Malocclusion', 'Incisor trim', null, DR_BELL),
  note(380, 'Scratch on the nose', null, 'Cleaned and monitored', null, DR_RAMAN),
  note(520, 'Weight check', null, 'None needed', null, DR_BELL),
]

const DEMO_RECORDS: readonly (readonly DemoRecordSpec[])[] = [
  BELLA_RECORDS,
  MISO_RECORDS,
  COCO_RECORDS,
  NALA_RECORDS,
  PEPPER_RECORDS,
  JUNIPER_RECORDS,
]

interface DemoVisitSpec {
  /** Index into `DEMO_PETS`, or null for a household visit (no pet). */
  petIndex: number | null
  dayOffset: number
  hour: number
  minute: number
  clinic: string
  purpose: string
  status: AppointmentStatus
  cancelReason?: string
}

/** 6 scheduled (next 21 days) + 13 completed + 3 cancelled + 2 no-show. */
const DEMO_VISITS: readonly DemoVisitSpec[] = [
  // Upcoming, both clinics.
  {
    petIndex: 0,
    dayOffset: 2,
    hour: 9,
    minute: 30,
    clinic: PAWS,
    purpose: 'Annual wellness check',
    status: 'scheduled',
  },
  {
    petIndex: 1,
    dayOffset: 4,
    hour: 14,
    minute: 15,
    clinic: RIVERSIDE,
    purpose: 'FeLV booster review',
    status: 'scheduled',
  },
  {
    petIndex: 2,
    dayOffset: 7,
    hour: 10,
    minute: 0,
    clinic: PAWS,
    purpose: 'Rabies booster',
    status: 'scheduled',
  },
  {
    petIndex: 3,
    dayOffset: 11,
    hour: 11,
    minute: 30,
    clinic: RIVERSIDE,
    purpose: 'Dental cleaning',
    status: 'scheduled',
  },
  {
    petIndex: 4,
    dayOffset: 16,
    hour: 15,
    minute: 45,
    clinic: PAWS,
    purpose: 'RHDV2 booster',
    status: 'scheduled',
  },
  {
    petIndex: null,
    dayOffset: 21,
    hour: 9,
    minute: 0,
    clinic: RIVERSIDE,
    purpose: 'Household visit — multi-pet check',
    status: 'scheduled',
  },
  // Completed, last 12 months.
  {
    petIndex: 0,
    dayOffset: -20,
    hour: 14,
    minute: 0,
    clinic: PAWS,
    purpose: 'Ear infection recheck',
    status: 'completed',
  },
  {
    petIndex: 1,
    dayOffset: -38,
    hour: 9,
    minute: 30,
    clinic: PAWS,
    purpose: 'Annual wellness check',
    status: 'completed',
  },
  {
    petIndex: 2,
    dayOffset: -70,
    hour: 10,
    minute: 15,
    clinic: RIVERSIDE,
    purpose: 'Puppy vaccination series',
    status: 'completed',
  },
  {
    petIndex: 3,
    dayOffset: -95,
    hour: 13,
    minute: 0,
    clinic: PAWS,
    purpose: 'Senior cat wellness check',
    status: 'completed',
  },
  {
    petIndex: 4,
    dayOffset: -120,
    hour: 16,
    minute: 0,
    clinic: RIVERSIDE,
    purpose: 'Nail trim and weight check',
    status: 'completed',
  },
  {
    petIndex: 5,
    dayOffset: -150,
    hour: 11,
    minute: 0,
    clinic: PAWS,
    purpose: 'Wellness check',
    status: 'completed',
  },
  {
    petIndex: 0,
    dayOffset: -190,
    hour: 8,
    minute: 45,
    clinic: RIVERSIDE,
    purpose: 'Dental cleaning',
    status: 'completed',
  },
  {
    petIndex: 1,
    dayOffset: -215,
    hour: 15,
    minute: 30,
    clinic: RIVERSIDE,
    purpose: 'Dental cleaning',
    status: 'completed',
  },
  {
    petIndex: 2,
    dayOffset: -250,
    hour: 9,
    minute: 0,
    clinic: PAWS,
    purpose: 'Bordetella booster',
    status: 'completed',
  },
  {
    petIndex: 3,
    dayOffset: -280,
    hour: 14,
    minute: 45,
    clinic: RIVERSIDE,
    purpose: 'Bloodwork review',
    status: 'completed',
  },
  {
    petIndex: 4,
    dayOffset: -310,
    hour: 10,
    minute: 30,
    clinic: PAWS,
    purpose: 'GI check',
    status: 'completed',
  },
  {
    petIndex: 5,
    dayOffset: -330,
    hour: 16,
    minute: 15,
    clinic: RIVERSIDE,
    purpose: 'Deworming follow-up',
    status: 'completed',
  },
  {
    petIndex: 0,
    dayOffset: -360,
    hour: 12,
    minute: 0,
    clinic: PAWS,
    purpose: 'Limp check',
    status: 'completed',
  },
  // Cancelled, with a reason the UI can show.
  {
    petIndex: 2,
    dayOffset: -55,
    hour: 10,
    minute: 0,
    clinic: PAWS,
    purpose: 'Grooming appointment',
    status: 'cancelled',
    cancelReason: 'Household was sick; rebooked for the following week',
  },
  {
    petIndex: 1,
    dayOffset: -160,
    hour: 14,
    minute: 0,
    clinic: RIVERSIDE,
    purpose: 'Dental cleaning',
    status: 'cancelled',
    cancelReason: 'Clinic rescheduled the theatre slot',
  },
  {
    petIndex: 3,
    dayOffset: -240,
    hour: 9,
    minute: 15,
    clinic: PAWS,
    purpose: 'Vaccination appointment',
    status: 'cancelled',
    cancelReason: 'Owner was travelling for work',
  },
  // No-shows, past.
  {
    petIndex: 4,
    dayOffset: -85,
    hour: 11,
    minute: 0,
    clinic: RIVERSIDE,
    purpose: 'Wellness check',
    status: 'no_show',
  },
  {
    petIndex: 5,
    dayOffset: -200,
    hour: 13,
    minute: 30,
    clinic: PAWS,
    purpose: 'Vaccination appointment',
    status: 'no_show',
  },
]

interface DemoJournalSpec {
  daysAgo: number
  hour: number
  minute: number
  kind: JournalKind
  note: string
  durationMinutes: number | null
}

/** Ten entries per pet over ~90 days; all seven kinds appear, walks carry minutes. */
function entry(
  daysAgo: number,
  hour: number,
  minute: number,
  kind: JournalKind,
  note: string,
  durationMinutes: number | null = null,
): DemoJournalSpec {
  return { daysAgo, hour, minute, kind, note, durationMinutes }
}

const BELLA_JOURNAL: readonly DemoJournalSpec[] = [
  entry(0, 7, 10, 'walk', 'Morning loop around the block', 30),
  entry(0, 18, 5, 'fed', 'Dinner: chicken and rice'),
  entry(2, 6, 55, 'walk', 'Sunrise walk at the park', 45),
  entry(5, 19, 0, 'training', 'Recall practice in the garden', 20),
  entry(9, 8, 30, 'meds', 'Joint supplement with breakfast'),
  entry(14, 7, 15, 'walk', 'River trail, off-leash', 60),
  entry(21, 10, 0, 'grooming', 'Bath and brush after the beach', 40),
  entry(33, 20, 15, 'note', 'Slept through the thunderstorm'),
  entry(51, 7, 40, 'walk', 'Short sniff walk, hot morning', 15),
  entry(78, 9, 0, 'symptom', 'Sneezed twice after breakfast'),
]

const MISO_JOURNAL: readonly DemoJournalSpec[] = [
  entry(0, 7, 0, 'fed', 'Half a can of salmon pâté'),
  entry(1, 20, 30, 'note', 'Claimed the sunny windowsill all afternoon'),
  entry(3, 21, 0, 'grooming', 'Brushed out the winter coat', 15),
  entry(6, 8, 45, 'meds', 'Flea spot-on treatment'),
  entry(11, 7, 20, 'fed', 'Dry food refill, measured portion'),
  entry(18, 22, 0, 'note', 'Zoomies at 10 pm'),
  entry(26, 9, 30, 'symptom', 'Watery left eye'),
  entry(39, 20, 40, 'training', 'Clicker session: target touch', 10),
  entry(57, 7, 5, 'fed', 'Dinner: tuna in broth'),
  entry(83, 8, 0, 'note', 'Vet says the weight is stable'),
]

const COCO_JOURNAL: readonly DemoJournalSpec[] = [
  entry(0, 6, 30, 'walk', 'Early park run', 45),
  entry(2, 19, 15, 'fed', 'Puppy kibble, split portion'),
  entry(4, 17, 0, 'training', 'Sit-stay with distractions', 25),
  entry(8, 8, 0, 'meds', 'Worming tablet'),
  entry(13, 7, 0, 'walk', 'Neighbourhood loop', 30),
  entry(20, 18, 30, 'fed', 'Dinner with pumpkin purée'),
  entry(29, 11, 0, 'grooming', 'Nail trim', 15),
  entry(41, 9, 45, 'note', 'First swim in the river'),
  entry(62, 7, 30, 'walk', 'Long sniff walk', 55),
  entry(86, 14, 0, 'symptom', 'Scratching the right ear'),
]

const NALA_JOURNAL: readonly DemoJournalSpec[] = [
  entry(0, 8, 15, 'fed', 'Senior wet food, half a packet'),
  entry(2, 21, 30, 'meds', 'Glucosamine mixed into dinner'),
  entry(5, 19, 0, 'grooming', 'Gentle brush and nail check', 20),
  entry(10, 8, 30, 'fed', 'Breakfast, two small servings'),
  entry(17, 12, 0, 'note', 'Napped on the warm laundry'),
  entry(24, 21, 15, 'note', 'Slow on the stairs today; carried her up'),
  entry(35, 9, 0, 'symptom', 'Limped after a jump'),
  entry(48, 7, 45, 'fed', 'Breakfast: senior kibble'),
  entry(65, 20, 0, 'grooming', 'Brushed the matted patch', 15),
  entry(80, 10, 30, 'meds', 'Joint supplement'),
]

const PEPPER_JOURNAL: readonly DemoJournalSpec[] = [
  entry(0, 7, 30, 'fed', 'Fresh timothy hay and greens'),
  entry(1, 19, 0, 'fed', 'Evening pellets, measured'),
  entry(4, 9, 0, 'grooming', 'Gentle coat brush', 10),
  entry(7, 8, 0, 'meds', 'Gut motility support'),
  entry(12, 18, 45, 'note', 'Binkies after the hay refill'),
  entry(19, 7, 45, 'fed', 'Parsley and romaine'),
  entry(27, 20, 0, 'symptom', 'Slightly fewer droppings overnight'),
  entry(38, 10, 0, 'training', 'Hand-feeding to build trust', 10),
  entry(54, 8, 30, 'grooming', 'Nail trim', 12),
  entry(75, 7, 20, 'fed', 'Morning hay top-up'),
]

const JUNIPER_JOURNAL: readonly DemoJournalSpec[] = [
  entry(0, 7, 45, 'fed', 'Pellet breakfast and hay'),
  entry(2, 8, 0, 'grooming', 'Fur check', 8),
  entry(5, 19, 30, 'note', 'Digging in the corner of the pen'),
  entry(9, 8, 15, 'meds', 'Deworming paste'),
  entry(15, 18, 30, 'fed', 'Evening greens'),
  entry(22, 9, 0, 'training', 'Crate confidence, five minutes', 5),
  entry(31, 20, 15, 'symptom', 'Soft droppings'),
  entry(44, 7, 30, 'fed', 'Hay refill'),
  entry(59, 10, 30, 'grooming', 'Brush after the moult', 10),
  entry(88, 8, 45, 'note', 'Settled in quickly after the move'),
]

const DEMO_JOURNAL: readonly (readonly DemoJournalSpec[])[] = [
  BELLA_JOURNAL,
  MISO_JOURNAL,
  COCO_JOURNAL,
  NALA_JOURNAL,
  PEPPER_JOURNAL,
  JUNIPER_JOURNAL,
]

/** Builds the whole household, in the frozen `createdAt` row order. */
export function buildDemoHousehold(context: DemoHouseholdContext): DemoHouseholdRows {
  const { today, seedIso, createdAt } = context

  const nextPetId = idCursor(demoPetIds, 'pet')
  const pets: Pet[] = DEMO_PETS.map((spec) =>
    parseRow(
      petSchema,
      {
        id: nextPetId(),
        ownerId: OWNER_ID,
        name: spec.name,
        species: spec.species,
        breed: spec.breed,
        sex: spec.sex,
        dateOfBirth: addMonths(today, -spec.ageMonths),
        weightKg: spec.weightKg,
        microchip: spec.microchip,
        createdAt: createdAt(),
        updatedAt: seedIso,
      },
      'demo pet',
    ),
  )

  const nextVaccinationId = idCursor(demoVaccinationIds, 'vaccination')
  const vaccinations: Vaccination[] = DEMO_DOSES.flatMap((plan, petIndex) => {
    const petId = petAt(pets, petIndex).id
    return plan.map((dosePlan) =>
      parseRow(
        vaccinationSchema,
        {
          id: nextVaccinationId(),
          petId,
          vaccineTypeId: dosePlan.vaccineTypeId,
          vaccineName: dosePlan.vaccineName,
          vaccinationDate: addDays(today, -dosePlan.givenDaysAgo),
          nextDueDate: dosePlan.dueInDays === null ? null : addDays(today, dosePlan.dueInDays),
          vetName: dosePlan.vetName,
          createdAt: createdAt(),
        },
        'demo vaccination',
      ),
    )
  })

  const nextHealthRecordId = idCursor(demoHealthRecordIds, 'health record')
  const healthRecords: HealthRecord[] = DEMO_RECORDS.flatMap((plan, petIndex) => {
    const petId = petAt(pets, petIndex).id
    return plan.map((recordPlan) =>
      parseRow(
        healthRecordSchema,
        {
          id: nextHealthRecordId(),
          petId,
          recordedOn: addDays(today, -recordPlan.recordedDaysAgo),
          condition: recordPlan.condition,
          diagnosis: recordPlan.diagnosis,
          treatment: recordPlan.treatment,
          prescribedMedication: recordPlan.prescribedMedication,
          vetName: recordPlan.vetName,
          createdAt: createdAt(),
        },
        'demo health record',
      ),
    )
  })

  const nextAppointmentId = idCursor(demoAppointmentIds, 'appointment')
  const appointments: Appointment[] = DEMO_VISITS.map((visitPlan) => {
    const scheduledAt = atLocal(
      addDays(today, visitPlan.dayOffset),
      visitPlan.hour,
      visitPlan.minute,
    )
    return parseRow(
      appointmentSchema,
      {
        id: nextAppointmentId(),
        petId: visitPlan.petIndex === null ? null : petAt(pets, visitPlan.petIndex).id,
        clinicName: visitPlan.clinic,
        purpose: visitPlan.purpose,
        scheduledAt,
        status: visitPlan.status,
        completedAt:
          visitPlan.status === 'completed'
            ? new Date(Date.parse(scheduledAt) + 45 * 60 * 1000).toISOString()
            : null,
        cancelReason: visitPlan.status === 'cancelled' ? (visitPlan.cancelReason ?? null) : null,
        createdAt: createdAt(),
        updatedAt: seedIso,
      },
      'demo appointment',
    )
  })

  const nextJournalId = idCursor(demoJournalEntryIds, 'journal entry')
  const journal: JournalEntry[] = DEMO_JOURNAL.flatMap((plan, petIndex) => {
    const petId = petAt(pets, petIndex).id
    return plan.map((entryPlan) =>
      parseRow(
        journalEntrySchema,
        {
          id: nextJournalId(),
          petId,
          kind: entryPlan.kind,
          occurredAt: atLocal(addDays(today, -entryPlan.daysAgo), entryPlan.hour, entryPlan.minute),
          note: entryPlan.note,
          durationMinutes: entryPlan.durationMinutes,
          createdAt: createdAt(),
          updatedAt: seedIso,
        },
        'demo journal entry',
      ),
    )
  })

  assertRowCount('pet', pets.length, demoPetIds.length)
  assertRowCount('vaccination', vaccinations.length, demoVaccinationIds.length)
  assertRowCount('health record', healthRecords.length, demoHealthRecordIds.length)
  assertRowCount('appointment', appointments.length, demoAppointmentIds.length)
  assertRowCount('journal entry', journal.length, demoJournalEntryIds.length)

  return { pets, vaccinations, healthRecords, appointments, journal }
}

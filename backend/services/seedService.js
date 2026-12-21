import bcrypt from 'bcryptjs';
import { query, queryOne, execute, insertReturning } from '../config/db.js';
import { computeSlaDeadline } from './complaintService.js';

const CATEGORIES = [
  ['Road and pothole issues', 'Potholes, cracked asphalt, damaged sidewalks, and road signage hazards.', 72],
  ['Garbage and waste management', 'Uncollected trash, overflowing bins, illegal dumping, and recycling issues.', 24],
  ['Water supply problems', 'Pipe leaks, water main breaks, low pressure, and water quality concerns.', 12],
  ['Drainage and sewage', 'Blocked storm drains, sewage overflows, flooding, and foul odor complaints.', 24],
  ['Streetlight failures', 'Non-functioning streetlights, flickering lamps, and exposed wiring.', 48],
  ['Public sanitation', 'Public restroom upkeep, pest control, street sweeping, and hygiene issues.', 36],
  ['Other municipal issues', 'Park maintenance, noise complaints, fallen trees, and general civic matters.', 96],
];

const DEPARTMENTS = [
  ['Public Works & Roads', 'Roadway resurfacing, pothole patching, curbs, sidewalks, and traffic signs.', 'roads@civicconnect.gov'],
  ['Sanitation & Waste Management', 'Curbside waste pickup, public bin servicing, and street cleanliness.', 'sanitation@civicconnect.gov'],
  ['Water Resources Department', 'Municipal water distribution, leak repair, and quality monitoring.', 'water@civicconnect.gov'],
  ['Drainage & Wastewater', 'Stormwater channels, culvert maintenance, and sewer line operations.', 'drainage@civicconnect.gov'],
  ['Electrical & Street Lighting', 'Streetlight grid upkeep, LED retrofits, and electrical safety.', 'lighting@civicconnect.gov'],
  ['Parks & Municipal Services', 'Public spaces, urban forestry, code enforcement, and miscellaneous requests.', 'services@civicconnect.gov'],
];

const CITIZENS = [
  ['Maya Patel', 'citizen@civicconnect.gov', '512-555-0101'],
  ['Liam Anderson', 'liam.anderson@example.com', '512-555-0102'],
  ['Sofia Morales', 'sofia.morales@example.com', '512-555-0103'],
  ['Noah Jenkins', 'noah.jenkins@example.com', '512-555-0104'],
  ['Priya Nair', 'priya.nair@example.com', '512-555-0105'],
  ['Ethan Brooks', 'ethan.brooks@example.com', '512-555-0106'],
  ['Ava Chen', 'ava.chen@example.com', '512-555-0107'],
  ['Lucas Rivera', 'lucas.rivera@example.com', '512-555-0108'],
  ['Hannah Kim', 'hannah.kim@example.com', '512-555-0109'],
  ['Daniel Foster', 'daniel.foster@example.com', '512-555-0110'],
  ['Zara Al-Mansoor', 'zara.almansoor@example.com', '512-555-0111'],
  ['Caleb Wright', 'caleb.wright@example.com', '512-555-0112'],
  ['Chloe Bennett', 'chloe.bennett@example.com', '512-555-0113'],
  ['Arjun Mehta', 'arjun.mehta@example.com', '512-555-0114'],
  ['Grace Sullivan', 'grace.sullivan@example.com', '512-555-0115'],
  ['Mateo Delgado', 'mateo.delgado@example.com', '512-555-0116'],
  ['Olivia Parker', 'olivia.parker@example.com', '512-555-0117'],
  ['Samuel Okafor', 'samuel.okafor@example.com', '512-555-0118'],
  ['Elena Popescu', 'elena.popescu@example.com', '512-555-0119'],
  ['Isaac Torres', 'isaac.torres@example.com', '512-555-0120'],
];

const ADMINS = [
  ['Jordan Vance', 'admin@civicconnect.gov', '512-555-0201'],
  ['Rachel Lin', 'rachel.lin@civicconnect.gov', '512-555-0202'],
  ['Marcus Sterling', 'marcus.sterling@civicconnect.gov', '512-555-0203'],
];

const OWNERS_AND_BUSINESSES = [
  {
    owner: ['Claire Donovan', 'owner@civicconnect.gov', '512-555-0301'],
    business: {
      name: 'Congress Roasters & Bakery',
      category: 'Cafe & Bakery',
      description: 'Independent specialty coffee roaster serving organic pour-overs, sourdough pastries, and breakfast sandwiches.',
      address: '812 Congress Ave, Downtown, Austin, TX',
      lat: 30.2704,
      lng: -97.7423,
      phone: '512-555-1301',
      email: 'hello@congressroasters.com',
      hours: 'Mon-Sun: 6:30 AM - 6:00 PM',
      views: 342,
      products: [
        ['Single-Origin Cold Brew', '18-hour slow-steeped Ethiopian cold brew coffee.', 5.5, 'In Stock'],
        ['Artisan Sourdough Loaf', 'Naturally leavened country loaf baked fresh daily.', 8.75, 'In Stock'],
        ['Almond Croissant', 'Twice-baked flaky croissant with toasted almond cream.', 4.95, 'In Stock'],
        ['Catering Coffee Box', '96 oz insulated carafe serving 10-12 guests.', 24.0, 'Available'],
      ],
    },
  },
  {
    owner: ['David Cho', 'david.cho@greenleafmarket.com', '512-555-0302'],
    business: {
      name: 'GreenLeaf Neighborhood Market',
      category: 'Grocery & Organic',
      description: 'Family-run organic grocer stocking farm-fresh produce, dairy, pantry staples, and local honey.',
      address: '1405 S First St, Bouldin Creek, Austin, TX',
      lat: 30.2508,
      lng: -97.7549,
      phone: '512-555-1302',
      email: 'care@greenleafmarket.com',
      hours: 'Mon-Sat: 8:00 AM - 9:00 PM, Sun: 9:00 AM - 7:00 PM',
      views: 289,
      products: [
        ['Weekly Local Produce Box', 'Curated seasonal vegetables from regional farms.', 32.0, 'In Stock'],
        ['Raw Hill Country Honey (16oz)', 'Unfiltered wildflower honey harvested locally.', 12.5, 'In Stock'],
        ['Free-Range Pasture Eggs', 'One dozen brown eggs from happy hens.', 6.25, 'In Stock'],
      ],
    },
  },
  {
    owner: ['Carlos Mendez', 'carlos@oakwoodhardware.com', '512-555-0303'],
    business: {
      name: 'Oakwood Hardware & Supply',
      category: 'Hardware & Home',
      description: 'Trusted neighborhood hardware store offering plumbing supplies, tools, paint matching, and key cutting.',
      address: '2210 E Cesar Chavez St, East Austin, TX',
      lat: 30.2557,
      lng: -97.7192,
      phone: '512-555-1303',
      email: 'support@oakwoodhardware.com',
      hours: 'Mon-Sat: 7:30 AM - 7:00 PM',
      views: 214,
      products: [
        ['Emergency Pipe Repair Kit', 'Self-fusing tape, clamps, and epoxy putty.', 18.99, 'In Stock'],
        ['Precision Key Duplication', 'Fast copy service for residential and padlock keys.', 4.5, 'Available'],
        ['LED Floodlight 50W', 'Weatherproof outdoor security lamp, daylight 5000K.', 39.95, 'In Stock'],
      ],
    },
  },
  {
    owner: ['Nadia Hassan', 'nadia@midtownpharmacy.com', '512-555-0304'],
    business: {
      name: 'Midtown Care Pharmacy',
      category: 'Health & Pharmacy',
      description: 'Independent community pharmacy with same-day prescription delivery, immunizations, and wellness counseling.',
      address: '501 W 38th St, Hyde Park, Austin, TX',
      lat: 30.3016,
      lng: -97.7436,
      phone: '512-555-1304',
      email: 'rx@midtownpharmacy.com',
      hours: 'Mon-Fri: 8:30 AM - 7:00 PM, Sat: 9:00 AM - 3:00 PM',
      views: 267,
      products: [
        ['Same-Day Prescription Delivery', 'Local courier drop-off within a 6-mile radius.', 5.0, 'Available'],
        ['Seasonal Flu Vaccination', 'Walk-in or scheduled immunization clinic.', 0.0, 'Available'],
        ['Family First-Aid Kit', '110-piece OSHA-compliant emergency kit.', 26.5, 'In Stock'],
      ],
    },
  },
  {
    owner: ['Trevor Walsh', 'trevor@lonewrenchauto.com', '512-555-0305'],
    business: {
      name: 'Lone Wrench Auto & Tire',
      category: 'Automotive',
      description: 'ASE-certified neighborhood garage providing honest diagnostics, brake repairs, and tire alignments.',
      address: '3112 N Lamar Blvd, Austin, TX',
      lat: 30.3005,
      lng: -97.7471,
      phone: '512-555-1305',
      email: 'service@lonewrenchauto.com',
      hours: 'Mon-Fri: 8:00 AM - 5:30 PM',
      views: 195,
      products: [
        ['Full Synthetic Oil Change', 'Up to 5 quarts synthetic oil, filter, and 20-point check.', 79.99, 'Available'],
        ['Four-Wheel Laser Alignment', 'Precision camber, caster, and toe calibration.', 109.0, 'Available'],
        ['Brake Pad Replacement', 'Front or rear ceramic pads with rotor inspection.', 185.0, 'Available'],
      ],
    },
  },
  {
    owner: ['Meera Krishnan', 'meera@brightbyteit.com', '512-555-0306'],
    business: {
      name: 'BrightByte Tech Repair',
      category: 'Electronics & Repair',
      description: 'Fast laptop, phone, and small-business IT support including screen replacement and Wi-Fi setup.',
      address: '604 E 6th St, Downtown, Austin, TX',
      lat: 30.2669,
      lng: -97.7372,
      phone: '512-555-1306',
      email: 'desk@brightbyteit.com',
      hours: 'Mon-Sat: 10:00 AM - 7:00 PM',
      views: 248,
      products: [
        ['Smartphone Screen Repair', 'Same-day OLED glass replacement with 90-day warranty.', 129.0, 'Available'],
        ['Laptop SSD Upgrade', 'Data migration and high-speed 1TB NVMe installation.', 149.0, 'In Stock'],
        ['Small Business Network Setup', 'Commercial mesh Wi-Fi and firewall configuration.', 299.0, 'Available'],
      ],
    },
  },
  {
    owner: ['Rosa Alvarez', 'rosa@bloomandstem.com', '512-555-0307'],
    business: {
      name: 'Bloom & Stem Florist',
      category: 'Retail & Gifts',
      description: 'Boutique flower shop crafting seasonal bouquets, indoor plants, and event centerpieces.',
      address: '1108 S Congress Ave, SoCo, Austin, TX',
      lat: 30.2528,
      lng: -97.7495,
      phone: '512-555-1307',
      email: 'orders@bloomandstem.com',
      hours: 'Tue-Sun: 9:30 AM - 6:00 PM',
      views: 176,
      products: [
        ['Seasonal Market Bouquet', 'Hand-tied fresh blooms wrapped in kraft paper.', 45.0, 'In Stock'],
        ['Low-Light Indoor Fern', 'Ceramic-potted Boston fern ideal for offices.', 34.0, 'In Stock'],
        ['Event Table Centerpiece', 'Custom floral arrangement for banquets and weddings.', 85.0, 'On Order'],
      ],
    },
  },
  {
    owner: ['Kevin Boateng', 'kevin@swiftstitch.com', '512-555-0308'],
    business: {
      name: 'SwiftStitch Tailoring & Dry Clean',
      category: 'Services & Apparel',
      description: 'Eco-friendly dry cleaning, custom suit alterations, uniform mending, and zipper replacements.',
      address: '1903 Guadalupe St, West Campus, Austin, TX',
      lat: 30.2819,
      lng: -97.7422,
      phone: '512-555-1308',
      email: 'info@swiftstitch.com',
      hours: 'Mon-Fri: 8:00 AM - 6:30 PM, Sat: 9:00 AM - 4:00 PM',
      views: 158,
      products: [
        ['Pant Hemming', '24-hour turnaround machine or blind hem.', 16.0, 'Available'],
        ['Two-Piece Suit Dry Clean', 'Non-toxic solvent cleaning with crisp steam press.', 22.0, 'Available'],
        ['Custom Jacket Tailoring', 'Sleeve, waist, and shoulder adjustment.', 65.0, 'Available'],
      ],
    },
  },
  {
    owner: ['Sarah Lindqvist', 'sarah@coreflowstudio.com', '512-555-0309'],
    business: {
      name: 'CoreFlow Wellness Studio',
      category: 'Fitness & Wellness',
      description: 'Community yoga, pilates, and mobility studio welcoming beginners and seasoned athletes alike.',
      address: '2400 E 5th St, Holly, Austin, TX',
      lat: 30.2598,
      lng: -97.7168,
      phone: '512-555-1309',
      email: 'namaste@coreflowstudio.com',
      hours: 'Mon-Sun: 6:00 AM - 8:30 PM',
      views: 311,
      products: [
        ['Drop-In Yoga Class', '60-minute vinyasa or restorative session.', 20.0, 'Available'],
        ['Unlimited Monthly Pass', 'All mat classes, workshops, and open studio access.', 115.0, 'Available'],
        ['Cork Yoga Mat', 'Eco-friendly non-slip studio mat.', 58.0, 'In Stock'],
      ],
    },
  },
  {
    owner: ['Omar Farooq', 'omar@riversidebooks.com', '512-555-0310'],
    business: {
      name: 'Riverside Bookshop & Prints',
      category: 'Retail & Gifts',
      description: 'Independent bookstore carrying fiction, local history, children’s titles, and neighborhood art prints.',
      address: '920 E Riverside Dr, Austin, TX',
      lat: 30.2496,
      lng: -97.7376,
      phone: '512-555-1310',
      email: 'books@riversidebooks.com',
      hours: 'Mon-Sun: 10:00 AM - 8:00 PM',
      views: 223,
      products: [
        ['Curated Mystery Bundle', 'Three staff-picked paperback novels wrapped together.', 36.0, 'In Stock'],
        ['Vintage City Map Print (18x24)', 'Archival matte giclée print framed option available.', 42.0, 'In Stock'],
        ['Monthly Book Club Pass', 'Includes hardcover pick and discussion evening.', 28.0, 'Available'],
      ],
    },
  },
];

const COMPLAINT_TEMPLATES = [
  [0, 'Deep pothole near bus stop', 'Large asphalt crater about 18 inches wide causing cars to swerve into the bike lane.', '1200 Congress Ave, Downtown, Austin, TX', 30.2738, -97.7405, 'High'],
  [0, 'Cracked sidewalk outside elementary school', 'Uneven concrete slabs creating a tripping hazard for students and parents.', '1705 Barton Springs Rd, Austin, TX', 30.2641, -97.7642, 'Medium'],
  [0, 'Faded crosswalk markings at intersection', 'Pedestrian crossing stripes are nearly invisible during evening hours.', '400 E 6th St, Austin, TX', 30.2673, -97.7392, 'Medium'],
  [0, 'Missing stop sign after windstorm', 'Corner stop sign was knocked down and never reinstalled, risking collisions.', '2110 S Lamar Blvd, Austin, TX', 30.2484, -97.7728, 'Critical'],
  [0, 'Severe rutting on bridge approach', 'Heavy bus traffic has deformed the outer lane approaching the bridge deck.', '800 S Congress Ave, Austin, TX', 30.2562, -97.7484, 'High'],
  [0, 'Broken curb ramp lacking tactile strip', 'Wheelchair ramp has crumbling edges making crossing difficult.', '1420 E Cesar Chavez St, Austin, TX', 30.2572, -97.7289, 'Medium'],
  [0, 'Sinkhole forming near storm curb', 'Pavement depression about 3 feet across keeps expanding after rain.', '2904 Guadalupe St, Austin, TX', 30.2952, -97.7416, 'Critical'],
  [0, 'Loose metal road plate rattling loudly', 'Temporary steel plate shifts whenever trucks drive over it.', '1015 W 5th St, Austin, TX', 30.2698, -97.7556, 'Low'],
  [0, 'Multiple potholes along eastbound lane', 'Cluster of five potholes damaging tires along a 100-yard stretch.', '3201 E 7th St, Austin, TX', 30.2591, -97.7042, 'High'],
  [0, 'Damaged speed hump near park', 'Half of the rubber speed cushion detached and lies on the shoulder.', '1510 E 12th St, Austin, TX', 30.2735, -97.7224, 'Low'],
  [1, 'Overflowing public trash bins at plaza', 'Three bins have been overflowing since Friday creating litter across the walkway.', '301 W 2nd St, Downtown, Austin, TX', 30.2651, -97.7466, 'High'],
  [1, 'Missed curbside recycling pickup', 'Entire block was skipped on the scheduled Tuesday recycling collection route.', '1814 S First St, Austin, TX', 30.2465, -97.7568, 'Medium'],
  [1, 'Illegal furniture dumping in alley', 'Old mattresses, broken chairs, and drywall left behind commercial strip.', '2300 E 5th St, Austin, TX', 30.2602, -97.7181, 'High'],
  [1, 'Garbage truck leaking foul liquid', 'Hydraulic/trash fluid trail left down three blocks during morning route.', '610 W 38th St, Austin, TX', 30.3019, -97.7453, 'Medium'],
  [1, 'Scattered waste near construction site', 'Blown plastic sheeting and food wrappers accumulating along fence line.', '908 E Riverside Dr, Austin, TX', 30.2498, -97.7389, 'Low'],
  [1, 'Commercial dumpster lid broken open', 'Unsecured dumpster attracting raccoons and stray animals overnight.', '1212 E 6th St, Austin, TX', 30.2647, -97.7298, 'Medium'],
  [1, 'Uncollected green yard waste bags', 'Over 15 yard-waste bags left on the curb for more than ten days.', '2515 Enfield Rd, Austin, TX', 30.2812, -97.7681, 'Low'],
  [1, 'Broken glass pile near bike trail', 'Shattered bottles covering the shared commuter path near the pedestrian bridge.', '700 W Riverside Dr, Austin, TX', 30.2605, -97.7524, 'High'],
  [1, 'Bio-waste and syringes spotted behind garage', 'Improperly discarded medical trash requires urgent hazmat cleanup.', '412 Red River St, Austin, TX', 30.2654, -97.7351, 'Critical'],
  [2, 'Burst water main flooding intersection', 'Pressurized clean water gushing up through asphalt cracks onto the roadway.', '1110 W 6th St, Austin, TX', 30.2722, -97.7563, 'Critical'],
  [2, 'Persistent leak at fire hydrant base', 'Steady stream of potable water draining into the gutter for 48 hours.', '2004 S Congress Ave, Austin, TX', 30.2435, -97.7521, 'High'],
  [2, 'Low water pressure across apartment row', 'Tap flow dropped noticeably since utility valve work on Monday.', '3308 N Lamar Blvd, Austin, TX', 30.3029, -97.7465, 'High'],
  [2, 'Discolored brownish tap water', 'Rusty tint appearing in cold water taps during peak morning usage.', '1620 E MLK Jr Blvd, Austin, TX', 30.2811, -97.7248, 'High'],
  [2, 'Cracked water meter cover on sidewalk', 'Plastic utility vault lid collapsed exposing valve pit below.', '818 E 11th St, Austin, TX', 30.2711, -97.7339, 'Medium'],
  [2, 'Seeping underground pipe near lawn', 'Soggy marshy patch on public strip with no recent rainfall.', '2710 Exposition Blvd, Austin, TX', 30.2968, -97.7695, 'Medium'],
  [2, 'Drinking fountain leaking continuously in park', 'Metal fountain spigot stuck half open wasting gallons per hour.', '1300 Barton Springs Rd, Austin, TX', 30.2644, -97.7601, 'Low'],
  [2, 'Water quality metallic odor reported', 'Several neighbors noticed strong chlorine and metallic smell from taps.', '508 E Oltorf St, Austin, TX', 30.2379, -97.7438, 'Medium'],
  [3, 'Blocked storm drain causing street ponding', 'Leaves and mud completely seal the curb inlet grate after light showers.', '1408 S First St, Austin, TX', 30.2504, -97.7551, 'High'],
  [3, 'Raw sewage overflow from manhole', 'Foul wastewater bubbling out onto residential street near corner.', '2150 E Cesar Chavez St, Austin, TX', 30.2559, -97.7204, 'Critical'],
  [3, 'Collapsed culvert beside footpath', 'Concrete drainage pipe end broke away causing embankment erosion.', '1820 S Lakeshore Blvd, Austin, TX', 30.2421, -97.7213, 'High'],
  [3, 'Missing iron drain grate on road edge', 'Open 2-foot storm shaft hidden in shade poses danger to cyclists.', '940 E 7th St, Austin, TX', 30.2665, -97.7327, 'Critical'],
  [3, 'Persistent sewer odor outside cafe row', 'Strong sulfur smell radiating from curb grates every afternoon.', '612 Congress Ave, Austin, TX', 30.2683, -97.7431, 'Medium'],
  [3, 'Stagnant standing water in drainage ditch', 'Clogged ditch holding murky water for two weeks raising mosquito risk.', '3010 E 12th St, Austin, TX', 30.2739, -97.7078, 'Medium'],
  [3, 'Slow-draining intersection during storms', 'Water rises above curbs within 15 minutes of moderate rain.', '405 W 29th St, Austin, TX', 30.2951, -97.7434, 'High'],
  [3, 'Damaged concrete apron at retention basin', 'Cracking spillway wall diverting runoff toward adjacent sidewalk.', '2450 E 4th St, Austin, TX', 30.2584, -97.7152, 'Low'],
  [4, 'Row of four streetlights out along avenue', 'Dark 200-meter stretch leaves pedestrian walkway unlit after sunset.', '1100 E 6th St, Austin, TX', 30.2651, -97.7312, 'High'],
  [4, 'Flickering LED streetlamp outside clinic', 'Lamp strobes rapidly every few seconds distracting evening drivers.', '520 W 38th St, Austin, TX', 30.3018, -97.7441, 'Medium'],
  [4, 'Exposed wiring on knocked light pole base', 'Service hatch cover missing with live-looking conductors accessible.', '704 S First St, Austin, TX', 30.2564, -97.7521, 'Critical'],
  [4, 'Streetlight stuck on all day', 'Photocell sensor appears faulty wasting electricity since last week.', '1602 Guadalupe St, Austin, TX', 30.2792, -97.7429, 'Low'],
  [4, 'Dim park trail bollard lights', 'Six solar path lights along trail barely emit glow at night.', '1010 S Lakeshore Blvd, Austin, TX', 30.2472, -97.7294, 'Medium'],
  [4, 'Leaning lamppost after delivery truck bump', 'Aluminum pole tilted about 20 degrees toward the road lane.', '304 W 5th St, Austin, TX', 30.2681, -97.7469, 'High'],
  [4, 'Dark crosswalk pole near transit stop', 'Overhead mast lamp completely dead above busy bus transfer corner.', '2012 E Riverside Dr, Austin, TX', 30.2423, -97.7261, 'High'],
  [4, 'Corroded light junction box near curb', 'Rusted metal box split open near rain puddle beside pole.', '1324 E 11th St, Austin, TX', 30.2699, -97.7279, 'Medium'],
  [5, 'Public restroom out of soap and water', 'Park restroom sinks dry with locked handicap stall and broken latch.', '2100 Barton Springs Rd, Austin, TX', 30.2638, -97.7709, 'Medium'],
  [5, 'Rodent infestation around market alley', 'Repeated sightings of rats near unsealed grease traps and bins.', '514 E 5th St, Austin, TX', 30.2659, -97.7376, 'High'],
  [5, 'Graffiti and vandalism at bus shelter', 'Spray paint covering route schedule glass and bench.', '1700 S Congress Ave, Austin, TX', 30.2473, -97.7506, 'Low'],
  [5, 'Missed street sweeping leaving thick grit', 'Dust, oil sheen, and debris accumulating along gutter line.', '824 W 6th St, Austin, TX', 30.2712, -97.7531, 'Low'],
  [5, 'Strong urine odor in parking stairwell', 'Civic garage west stairwell requires power washing and sanitizing.', '200 E 2nd St, Austin, TX', 30.2643, -97.7418, 'Medium'],
  [5, 'Overflowing dog waste stations along trail', 'All three pet waste stations full with no bag refills left.', '1400 Town Lake Cir, Austin, TX', 30.2461, -97.7322, 'Low'],
  [5, 'Standing soapy runoff from unauthorized wash', 'Detergent foam entering neighborhood gutter continuously.', '2612 E 7th St, Austin, TX', 30.2603, -97.7124, 'Medium'],
  [6, 'Fallen oak branch blocking half of sidewalk', 'Large limb cracked after thunder squall blocking stroller path.', '1920 Enfield Rd, Austin, TX', 30.2797, -97.7611, 'High'],
  [6, 'Overgrown bushes obscuring traffic signal', 'Unpruned shrubs block driver view of right-turn arrow.', '3100 N Lamar Blvd, Austin, TX', 30.2998, -97.7473, 'Medium'],
  [6, 'Broken wooden slat on park bench', 'Splintered plank with protruding screw near playground.', '950 S First St, Austin, TX', 30.2546, -97.7532, 'Medium'],
  [6, 'Loud overnight generator noise complaint', 'Construction generator running continuously past 11 PM ordinance.', '450 W 3rd St, Austin, TX', 30.2662, -97.7484, 'Medium'],
  [6, 'Damaged chain-link fence around ballfield', 'Gap torn in outfield fence near sidewalk and roadway.', '2200 E 12th St, Austin, TX', 30.2741, -97.7159, 'Low'],
  [6, 'Abandoned bicycle chained to railing', 'Rusted frame missing both wheels blocking ADA handrail.', '1802 Guadalupe St, Austin, TX', 30.2814, -97.7423, 'Low'],
  [6, 'Loose playground swing chain', 'S-hook worn thin on bay #2 swing needing immediate inspection.', '1205 E Cesar Chavez St, Austin, TX', 30.2581, -97.7311, 'High'],
  [6, 'Peeling paint on community library ramp', 'Slippery slick surface when damp along main front entry.', '710 W Cesar Chavez St, Austin, TX', 30.2653, -97.7519, 'Medium'],
  [6, 'Unmarked speed trailer obstructing bike lane', 'Solar radar cart parked too far inside commuter bike lane.', '1518 S Lamar Blvd, Austin, TX', 30.2529, -97.7691, 'Low'],
  [6, 'Dead street tree leaning toward power line', 'Hollowed trunk showing heavy decay near residential corner.', '2810 Exposition Blvd, Austin, TX', 30.2981, -97.7699, 'High'],
];

const CATEGORY_TO_DEPT = [0, 1, 2, 3, 4, 1, 5];

export async function seedDatabase({ force = false } = {}) {
  const existingUsers = await queryOne(`SELECT COUNT(*) AS count FROM users`);
  if (!force && Number(existingUsers?.count || 0) > 0) {
    return { skipped: true, message: 'Database already seeded.' };
  }

  if (force) {
    for (const table of [
      'feedback',
      'complaint_status_history',
      'complaint_assignments',
      'complaint_images',
      'complaints',
      'products',
      'businesses',
      'departments',
      'categories',
      'users',
    ]) {
      await execute(`DELETE FROM ${table}`);
    }
  }

  // 1. Seed Categories
  const categoryRows = [];
  for (const [name, desc, slaHours] of CATEGORIES) {
    await execute(
      `INSERT INTO categories (category_name, description, sla_hours) VALUES (?, ?, ?)`,
      [name, desc, slaHours]
    );
  }
  const allCats = await query(`SELECT * FROM categories ORDER BY category_id ASC`);
  categoryRows.push(...allCats);

  // 2. Seed Departments
  const departmentRows = [];
  for (const [name, desc, email] of DEPARTMENTS) {
    await execute(
      `INSERT INTO departments (department_name, description, contact_email) VALUES (?, ?, ?)`,
      [name, desc, email]
    );
  }
  const allDepts = await query(`SELECT * FROM departments ORDER BY department_id ASC`);
  departmentRows.push(...allDepts);

  // Pre-hash passwords once per role group for fast seeding
  const [citizenHash, adminHash, ownerHash] = await Promise.all([
    bcrypt.hash('Citizen@123', 10),
    bcrypt.hash('Admin@123', 10),
    bcrypt.hash('Business@123', 10),
  ]);

  const now = new Date();
  const daysAgoIso = (days) => new Date(now.getTime() - days * 86400 * 1000).toISOString();

  // 3. Seed 20 Citizens
  const citizenIds = [];
  for (let i = 0; i < CITIZENS.length; i++) {
    const [fullName, email, phone] = CITIZENS[i];
    const id = await insertReturning(
      `INSERT INTO users (full_name, email, password_hash, phone, role, is_active, created_at)
       VALUES (?, ?, ?, ?, 'citizen', 1, ?)`,
      [fullName, email, citizenHash, phone, daysAgoIso(180 - i * 5)],
      'user_id'
    );
    citizenIds.push(id);
  }

  // 4. Seed 3 Admins
  const adminIds = [];
  for (let i = 0; i < ADMINS.length; i++) {
    const [fullName, email, phone] = ADMINS[i];
    const id = await insertReturning(
      `INSERT INTO users (full_name, email, password_hash, phone, role, is_active, created_at)
       VALUES (?, ?, ?, ?, 'admin', 1, ?)`,
      [fullName, email, adminHash, phone, daysAgoIso(220 - i * 10)],
      'user_id'
    );
    adminIds.push(id);
  }

  // 5. Seed 10 Business Owners, 10 Businesses & Products
  let productCount = 0;
  for (let i = 0; i < OWNERS_AND_BUSINESSES.length; i++) {
    const { owner, business } = OWNERS_AND_BUSINESSES[i];
    const ownerId = await insertReturning(
      `INSERT INTO users (full_name, email, password_hash, phone, role, is_active, created_at)
       VALUES (?, ?, ?, ?, 'business_owner', 1, ?)`,
      [owner[0], owner[1], ownerHash, owner[2], daysAgoIso(150 - i * 8)],
      'user_id'
    );

    const createdAt = daysAgoIso(145 - i * 8);
    const businessId = await insertReturning(
      `INSERT INTO businesses (
        owner_id, business_name, category, description, address, latitude, longitude,
        phone, email, operating_hours, status, views_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?, ?, ?)`,
      [
        ownerId,
        business.name,
        business.category,
        business.description,
        business.address,
        business.lat,
        business.lng,
        business.phone,
        business.email,
        business.hours,
        business.views,
        createdAt,
        createdAt,
      ],
      'business_id'
    );

    for (const [pName, pDesc, pPrice, pAvail] of business.products) {
      await execute(
        `INSERT INTO products (business_id, product_name, description, price, availability, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [businessId, pName, pDesc, pPrice, pAvail, createdAt]
      );
      productCount += 1;
    }
  }

  // 6. Seed 60 Complaints across the past ~180 days with realistic statuses, SLA, assignments, history & feedback
  const statusPool = [
    'Closed',
    'Resolved',
    'Resolved',
    'Closed',
    'In Progress',
    'Resolved',
    'Assigned',
    'Under Review',
    'Submitted',
    'Rejected',
  ];

  const feedbackComments = [
    'Crew responded promptly and patched the issue cleanly. Thank you!',
    'Great communication through the tracker timeline.',
    'Resolved faster than expected. Neighborhood looks much safer now.',
    'Problem fixed properly, though it took a couple days longer than quoted.',
    'Very pleased with the municipal team’s follow-through.',
    'Issue is completely resolved. Appreciate the transparent status updates.',
  ];

  const rejectionReasons = [
    'Location falls under private property HOA jurisdiction rather than municipal maintenance.',
    'Duplicate report consolidated with an active engineering ticket for the same block.',
    'Insufficient location detail provided; field crew could not verify reported issue.',
  ];

  for (let i = 0; i < COMPLAINT_TEMPLATES.length; i++) {
    const [catIdx, title, desc, address, lat, lng, priority] = COMPLAINT_TEMPLATES[i];
    const cat = categoryRows[catIdx];
    const dept = departmentRows[CATEGORY_TO_DEPT[catIdx]];
    const citizenId = citizenIds[i % citizenIds.length];
    const adminId = adminIds[i % adminIds.length];

    // Spread resolved/closed complaints across 6 months; keep active open ones recent so SLA stats are realistic
    let status;
    let submittedDate;
    if (i >= 48) {
      status = ['Submitted', 'Under Review', 'Assigned', 'In Progress'][i % 4];
      const hoursAgo = 4 + (i - 48) * 3;
      submittedDate = new Date(now.getTime() - hoursAgo * 3600 * 1000);
    } else if (i >= 40) {
      status = ['In Progress', 'Assigned', 'Resolved', 'Under Review'][i % 4];
      const hoursAgo = 26 + (i - 40) * 14;
      submittedDate = new Date(now.getTime() - hoursAgo * 3600 * 1000);
    } else {
      status = statusPool[i % statusPool.length];
      if (['Submitted', 'Under Review', 'Assigned', 'In Progress'].includes(status)) {
        status = i % 2 === 0 ? 'Resolved' : 'Closed';
      }
      const daysAgo = Math.round(((45 - i) / 45) * 165) + 4;
      submittedDate = new Date(now.getTime() - daysAgo * 86400 * 1000 - (i % 9) * 3600 * 1000);
    }
    const submittedIso = submittedDate.toISOString();
    const slaDeadlineIso = computeSlaDeadline(cat.sla_hours, priority, submittedDate);

    const trackingId = `CC-2026-${String(1001 + i).padStart(4, '0')}`;
    const isResolved = status === 'Resolved' || status === 'Closed';
    const isRejected = status === 'Rejected';

    let resolvedIso = null;
    if (isResolved) {
      // ~80% meet SLA, ~20% breach SLA slightly for realistic analytics
      const metSla = i % 5 !== 0;
      const slaWindowHours = Math.max(4, (new Date(slaDeadlineIso).getTime() - submittedDate.getTime()) / 3600000);
      const resolveHours = metSla
        ? Math.max(3, Math.round(slaWindowHours * (0.35 + ((i % 5) * 0.1))))
        : Math.round(slaWindowHours * 1.28);
      const resolvedDate = new Date(Math.min(now.getTime() - 3600 * 1000, submittedDate.getTime() + resolveHours * 3600 * 1000));
      resolvedIso = resolvedDate.toISOString();
    }

    const rejectionReason = isRejected ? rejectionReasons[i % rejectionReasons.length] : null;
    const updatedIso = resolvedIso || new Date(Math.min(now.getTime(), submittedDate.getTime() + 18 * 3600 * 1000)).toISOString();

    const complaintId = await insertReturning(
      `INSERT INTO complaints (
        tracking_id, user_id, title, description, category_id, priority, status,
        rejection_reason, latitude, longitude, address, submitted_at, resolved_at, sla_deadline, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        trackingId,
        citizenId,
        title,
        desc,
        cat.category_id,
        priority,
        status,
        rejectionReason,
        lat,
        lng,
        address,
        submittedIso,
        resolvedIso,
        slaDeadlineIso,
        updatedIso,
      ],
      'complaint_id'
    );

    // Status history timeline
    await execute(
      `INSERT INTO complaint_status_history (complaint_id, previous_status, new_status, remarks, updated_by, updated_at)
       VALUES (?, NULL, 'Submitted', ?, ?, ?)`,
      [complaintId, 'Complaint submitted via CivicConnect citizen portal.', citizenId, submittedIso]
    );

    const addHours = (iso, hrs) =>
      new Date(Math.min(now.getTime(), new Date(iso).getTime() + hrs * 3600 * 1000)).toISOString();

    if (status !== 'Submitted') {
      await execute(
        `INSERT INTO complaint_status_history (complaint_id, previous_status, new_status, remarks, updated_by, updated_at)
         VALUES (?, 'Submitted', 'Under Review', ?, ?, ?)`,
        [complaintId, 'Intake desk verified location coordinates and category.', adminId, addHours(submittedIso, 2)]
      );
    }

    if (isRejected) {
      await execute(
        `INSERT INTO complaint_status_history (complaint_id, previous_status, new_status, remarks, updated_by, updated_at)
         VALUES (?, 'Under Review', 'Rejected', ?, ?, ?)`,
        [complaintId, rejectionReason, adminId, addHours(submittedIso, 8)]
      );
      continue;
    }

    if (['Assigned', 'In Progress', 'Resolved', 'Closed'].includes(status)) {
      const assignTime = addHours(submittedIso, 4);
      await execute(
        `INSERT INTO complaint_assignments (complaint_id, department_id, assigned_to, assigned_at)
         VALUES (?, ?, ?, ?)`,
        [complaintId, dept.department_id, adminId, assignTime]
      );
      await execute(
        `INSERT INTO complaint_status_history (complaint_id, previous_status, new_status, remarks, updated_by, updated_at)
         VALUES (?, 'Under Review', 'Assigned', ?, ?, ?)`,
        [complaintId, `Dispatched to ${dept.department_name}.`, adminId, assignTime]
      );
    }

    if (['In Progress', 'Resolved', 'Closed'].includes(status)) {
      await execute(
        `INSERT INTO complaint_status_history (complaint_id, previous_status, new_status, remarks, updated_by, updated_at)
         VALUES (?, 'Assigned', 'In Progress', ?, ?, ?)`,
        [complaintId, 'Field crew on-site performing assessment and corrective work.', adminId, addHours(submittedIso, 10)]
      );
    }

    if (isResolved && resolvedIso) {
      await execute(
        `INSERT INTO complaint_status_history (complaint_id, previous_status, new_status, remarks, updated_by, updated_at)
         VALUES (?, 'In Progress', 'Resolved', ?, ?, ?)`,
        [complaintId, 'Corrective work completed and verified by supervisor.', adminId, resolvedIso]
      );
    }

    if (status === 'Closed' && resolvedIso) {
      await execute(
        `INSERT INTO complaint_status_history (complaint_id, previous_status, new_status, remarks, updated_by, updated_at)
         VALUES (?, 'Resolved', 'Closed', ?, ?, ?)`,
        [complaintId, 'Ticket formally closed after post-resolution QA check.', adminId, addHours(resolvedIso, 6)]
      );
    }

    // Add citizen feedback for ~75% of resolved/closed complaints
    if (isResolved && i % 4 !== 1) {
      const rating = i % 5 === 0 ? 3 : i % 3 === 0 ? 4 : 5;
      await execute(
        `INSERT INTO feedback (complaint_id, user_id, rating, comments, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [
          complaintId,
          citizenId,
          rating,
          feedbackComments[i % feedbackComments.length],
          addHours(resolvedIso, 10),
        ]
      );
    }
  }

  return {
    skipped: false,
    summary: {
      categories: categoryRows.length,
      departments: departmentRows.length,
      citizens: citizenIds.length,
      admins: adminIds.length,
      businesses: OWNERS_AND_BUSINESSES.length,
      products: productCount,
      complaints: COMPLAINT_TEMPLATES.length,
    },
  };
}

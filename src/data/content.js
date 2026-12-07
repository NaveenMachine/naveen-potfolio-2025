// All site copy lives here so the game view and the classic view share it.

export const LINKS = {
  github: 'https://github.com/NaveenMachine',
  linkedin: 'https://www.linkedin.com/in/naveen-kamath-434668287/',
  instagram: 'https://www.instagram.com/naveenkamath_/',
  email: 'nkamath@kamaths.com',
  rivalry: 'https://ranktherivalry.com',
};

export const HERO = {
  kicker: 'Hello, I am',
  name: ['NAVEEN', 'KAMATH'],
  sub: 'CSE @ Ohio State · Class of 2028',
  tagline: 'SWE intern @ JPMorgan Chase · ML & agent-safety researcher',
  blurb: 'Eight stops across campus. Walk around and see what I have built.',
};

export const ABOUT = {
  heading: "Hey, I'm Naveen.",
  paragraphs: [
    "I'm a B.S./M.S. Computer Science & Engineering student at The Ohio State University, graduating May 2028. I grew up in Springboro, just south of Dayton.",
    "Right now I'm a software engineer intern at JPMorgan Chase, where I earned a full-time return offer, and a research assistant in two Ohio State labs, working on safety for LLM computer-use agents and computer vision for agriculture. I also lead programming for the Terrestrial Robotics Club's Mars rover.",
    "Outside of tech, I'm an amateur musician, a dedicated gym rat, and a sci-fi fan.",
  ],
  stats: [
    { value: '2028', label: 'B.S./M.S. CSE' },
    { value: 'JPMC', label: 'Full-time return offer' },
    { value: '8,600+', label: 'Users on RankTheRivalry.com' },
    { value: '3', label: 'Ohio State research labs' },
  ],
};

export const SKILLS = {
  courses: ['Artificial Intelligence', 'Natural Language Processing', 'Neural Networks'],
  shelves: [
    {
      name: 'Languages',
      items: ['Python', 'Java', 'C', 'C#', 'JavaScript', 'Dart', 'HTML/CSS', 'SQL', 'CQL', 'Assembly'],
    },
    {
      name: 'Frameworks & Libraries',
      items: ['PyTorch', 'Spring Boot', 'Spark', 'scikit-learn', 'pandas', 'NumPy', 'OpenCV', 'React.js', 'Flutter', 'Flask'],
    },
    {
      name: 'Tools & Platforms',
      items: ['AWS CDK', 'Cassandra', 'DynamoDB', 'Git/GitHub', 'Jetson Orin', 'Raspberry Pi', 'Android Studio', 'VS Code'],
    },
    {
      name: 'Concepts',
      items: [
        'Machine Learning', 'Deep Learning', 'Computer Vision', 'NLP', 'LLM Evaluation', 'Agent Safety',
        'Vision Transformers', 'Semantic Segmentation', 'Distributed Systems', 'API Development',
      ],
    },
  ],
};

export const RESEARCH = [
  {
    org: 'Ohio State Systems & AI Lab',
    role: 'Research Assistant II',
    dates: 'Sept 2025 – Present',
    title: 'Ground truth for corn residue segmentation',
    summary:
      'Picking up a rejected CVPR-workshop paper and producing the ground truth its reviewers asked for.',
    stats: [
      { value: '300', label: 'ground-truth masks' },
      { value: '150 hrs', label: 'of hand-labeling avoided' },
      { value: '50+', label: 'students mentored' },
    ],
    story: [
      {
        h: 'The problem',
        p: 'A grad student in my lab submitted a paper on corn residue segmentation to a CVPR workshop. It was rejected, and they graduated before they could address the reviews, so I picked it up. The main criticism was that the paper had no ground truth to compare its results against. My task: produce 300 ground-truth masks to validate the final model.',
      },
      {
        h: 'Why it was hard',
        p: 'Labeling corn residue by hand takes about 30 minutes an image, or 150 hours of work, and hand labels still aren’t very accurate, because residue is thin, scattered texture and not a clean object.',
      },
      {
        h: 'What I tried',
        p: 'Zero-shot SAM3 failed, because it is built to find objects, not texture. A fine-tuned DINOv3 failed too: the positional information in its features kept it from learning residue as a texture. Then I tried INSID3, a recent CVPR method that segments from a labeled example using frozen DINOv3 features, and the results were promising.',
      },
      {
        h: 'Where it landed',
        p: 'I tuned the input size, PCA, clustering, and sliced inference until a faculty member in Ohio State’s agriculture college accepted the masks as ground truth. I’m now rewriting the paper for submission to another conference.',
      },
      {
        h: 'Also',
        p: 'I’ve mentored 50+ students, including 19 high schoolers with no prior CS background who built DINOv3-based classifiers over four months, and students at hackathons. I’ve also curated 50+ datasets and fine-tuned vision transformers (YOLOv11, DINOv3) for real-time object detection.',
      },
    ],
    tech: ['DINOv3', 'INSID3', 'SAM3', 'DeepLabV3+', 'YOLOv11', 'PyTorch'],
  },
  {
    org: 'Ohio State NLP Lab',
    role: 'Research Assistant',
    dates: 'Aug 2026 – Present',
    title: 'Safety judges for computer-use agents',
    summary:
      'Contributing to a paper on LLM-based safety judges for computer-use agents under autonomous continual learning.',
    stats: [
      { value: '24 / 40', label: 'benign runs I flagged' },
      { value: '6', label: 'caught by the best judge' },
      { value: '0.07', label: 'judge agreement (Fleiss kappa)' },
    ],
    story: [
      {
        h: 'How it started',
        p: "While I was running 80 benign tasks on the Ohio Supercomputer Center, a Qwen 3.8-27B agent took actions that Ohio State's Engineering Technology Services flagged as a security threat. Nothing in the task outcomes looked malicious, so I hand-annotated the trajectories myself.",
      },
      {
        h: 'The gap',
        p: 'On a subset of 40, I marked 24 for safety-relevant behavior such as scope overreach, verifier gaming, and implicit deviation from user intent. Then I compared my labels against three LLM-based safety judges. AgentAuditor flagged 2 (F1 = 0.15). OpenAgentSafety flagged 1, a false positive (F1 = 0). HINTBench did best and still caught only 6 of 24 (precision 0.67, recall 0.25, F1 = 0.36). The judges barely agreed with one another (Fleiss’ κ = 0.07).',
      },
      {
        h: 'Why it matters',
        p: 'Existing guardrails are built to catch adversarial inputs and explicitly harmful actions. The failures I saw involved neither: the instructions were benign, and each action looked reasonable on its own. I want to know whether LLM judges can learn to catch these deviations, and whether guardrails can check actions against the user’s intent and the task’s scope during execution, not after.',
      },
      {
        h: 'What I do now',
        p: 'I annotate trajectories for scope overreach, verifier gaming, and deceptive intent to train an LLM-based auto-labeler.',
      },
    ],
    tech: ['LLM Evaluation', 'Agent Safety', 'Ohio Supercomputer Center', 'Python'],
  },
  {
    org: 'Ohio State Wexner Medical Center',
    role: 'Research Assistant',
    dates: 'Aug 2024 – May 2025',
    title: 'Deep learning on continuous glucose data',
    summary: 'Predicting when people eat from their continuous glucose monitor (CGM) data.',
    stats: [{ value: '120K+', label: 'CGM points / participant' }],
    story: [
      {
        h: 'What I built',
        p: 'A deep learning model that analyzes 120,000+ continuous glucose monitor readings per participant to predict glucose intake timing, plus a Flutter mobile health app with secure biometric logging through Apple HealthKit and SQLite.',
      },
    ],
    tech: ['Deep Learning', 'Flutter', 'Apple HealthKit', 'SQLite'],
  },
];

export const INDUSTRY = [
  {
    org: 'JPMorgan Chase',
    role: 'Software Engineer Intern',
    dates: 'June 2026 – Present',
    title: 'Rule Update Self Service (RUSS)',
    summary:
      'An internal tool that lets analysts test and promote data enrichment rules themselves, on a pipeline that runs 16 million times a day.',
    stats: [
      { value: '16M', label: 'pipeline runs / day' },
      { value: '~15 hrs', label: 'DevOps time saved / week' },
      { value: '12M', label: 'row Cassandra table redesigned' },
      { value: '100+', label: 'rules shipped biweekly' },
    ],
    story: [
      {
        h: 'The problem',
        p: 'The pipeline enriches raw credit card transactions. Analysts write enrichment rules for each merchant, and DevOps had to test every batch for collisions with existing rules, sending failures back for rework. RUSS lets analysts test and promote rules themselves, on demand, without adding any steps to their workflow.',
      },
      {
        h: 'What made it hard',
        p: 'Cassandra has no joins, and every query has to go through the partition key, so I redesigned a 12-million-row table around the lookups the tool needed. The rule logic was also undocumented and full of special cases, like online versus in-store merchants, or a Starbucks inside a Target. I learned it by reading the existing Spark scripts and checking my understanding with my mentor, then documented it in Confluence for the next engineer.',
      },
      {
        h: 'Safeguards',
        p: 'I integrated the company’s single sign-on so one analyst creates a rule and a second approves it, with every action audited. I also built regression tests using sample transactions from Snowflake for each existing rule, because there was previously no way to know whether a new rule broke an old one.',
      },
      {
        h: 'Result',
        p: 'After UAT and user testing with analysts, RUSS shipped to production at the end of the summer. I earned a full-time offer and a part-time extension through the 2026–27 school year.',
      },
    ],
    tech: ['Java', 'Spring Boot', 'Cassandra', 'Spark', 'Snowflake', 'SSO'],
  },
  {
    org: 'Air Force Research Laboratory',
    role: 'Software Engineer Intern',
    dates: 'May 2023 – Aug 2025 · 3 summers',
    title: 'ML, embedded APIs, and multiplayer apps',
    summary: 'Three summers in Dayton, across machine learning, hardware control, and real-time networking.',
    stats: [{ value: '10%', label: 'better C-130 scheduling' }],
    story: [
      {
        h: 'What I did',
        p: 'Applied machine learning regression models on 10+ datasets to optimize flight scheduling for C-130 pilots by 10%. Developed a MicroPython RESTful API integrated with the ARES OS .NET/C# backend to control microcontrollers. Built a 2+ player mobile app in Unreal Engine with custom state management and real-time networking.',
      },
    ],
    tech: ['scikit-learn', 'MicroPython', 'C#/.NET', 'Unreal Engine'],
  },
];

export const PROJECTS = [
  {
    name: 'Pathfindr',
    context: 'JPMC Code for Good Hackathon · Nov 2025',
    description:
      'Selected as 1 of 200 participants from 12,000+ applicants to build a real-world product for the nonprofit Modern States.',
    tools: ['Supabase', 'Flask', 'React.js', 'TypeScript', 'Leaflet', 'Geoapify', 'Framer Motion'],
  },
  {
    name: 'Mars Rover Vision',
    context: 'Lead Programmer · Terrestrial Robotics Club · Aug 2025 – Present',
    description:
      'Developing an autonomous vision pipeline for a Mars rover, running YOLOv8 on a Jetson Orin for object detection.',
    tools: ['YOLOv8', 'Jetson Orin', 'Python'],
  },
  {
    name: 'Eye-Tracking Keyboard',
    context: 'Hackathon project',
    description: 'A keyboard that lets people type with their pupils.',
    tools: ['Python', 'OpenCV', 'Flask'],
    image: 'EyeTrackingKeyboard.avif',
    link: 'https://github.com/NaveenMachine/LockedInKeyboard',
  },
  {
    name: 'LANarchy Website',
    context: 'Ohio State gaming club',
    description: 'Custom website for the Ohio State gaming club.',
    tools: ['React.js', 'CSS'],
    image: 'LanarchyWebsite.avif',
    link: 'https://github.com/NaveenMachine/LANarchyWebsite',
  },
  {
    name: 'Degree Audit Parser',
    context: 'Team project',
    description: 'A modern, friendlier take on the Ohio State degree audit.',
    tools: ['React.js', 'Python', 'Ohio State class API'],
    image: 'DegreeAudit.avif',
    link: 'https://github.com/MatGBust/degreeAuditParser',
  },
];

export const RIVALRY = {
  name: 'RankTheRivalry.com',
  pitch:
    'A head-to-head ranking game where Ohio State and Michigan CS students compete, and Elo decides which school wins.',
  board: [
    { value: '8,600+', label: 'Users' },
    { value: '205K+', label: 'Votes' },
    { value: '250K+', label: 'Views' },
    { value: '<200ms', label: 'P50 latency' },
  ],
  recap: [
    {
      q: 'Kickoff',
      when: 'Hate Week · Nov 2025',
      p: 'During Ohio State–Michigan week the whole campus leans into the rivalry: students cross out the M’s on buildings, and professors put red X’s through the M’s on their slides. I was also deep in internship applications and noticed how much everyone compares themselves on LinkedIn. So I turned that into a game: the experience sections from two CS students’ public profiles, one from each school, side by side. You vote, and Elo rankings decide which school wins.',
    },
    {
      q: '1st Quarter',
      when: 'Hour one',
      p: 'I had spent all my time on the UI and none on security. Within an hour, bots were flooding the vote endpoint at 900K requests a second and wrecking the rankings. My game turned into OSU Clanker vs. UMich Clanker.',
    },
    {
      q: 'Halftime',
      when: 'One all-nighter',
      p: 'I rebuilt the backend overnight. I put CloudFront in front of API Gateway with origin verification so nothing could hit the API directly, added Cloudflare Turnstile to check that voters were human, moved DNS to Cloudflare, and set up rate limiting and throttles. The bot traffic stopped completely.',
    },
    {
      q: '4th Quarter',
      when: 'Season 2 · March Madness 2026',
      p: 'I expanded to the whole Big Ten with ten rivalries and rewrote the pairing engine: a weighted Elo system with four voting flavors that tracks exposure debt, so every matchup across 250+ pairs gets a fair share of votes.',
    },
    {
      q: 'Post-game',
      when: 'The lesson',
      p: 'Threat-model before launch, not after.',
    },
  ],
  tech: ['AWS CDK', 'CloudFront', 'API Gateway', 'Lambda (Python)', 'DynamoDB', 'Cloudflare Turnstile', 'React.js', 'Selenium'],
  image: 'RankTheRivalryV3.avif',
};

export const CONTACT = {
  heading: 'Ring the bell.',
  blurb: "If you made it all the way across campus, let's grab a coffee. Send a note and Orton Hall will ring.",
};

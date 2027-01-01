const fs = require('fs-extra');
const path = require('path');
const glob = require('glob');
const runtimeContent = require('./docs/js/content-data.js');

const DOCS_DIR = path.join(__dirname, 'docs');
const OUTPUT_FILE = path.join(DOCS_DIR, 'data', 'content.json');

// Ensure the data directory exists
fs.ensureDirSync(path.dirname(OUTPUT_FILE));

// Main content object that will be converted to JSON
const content = {
  conferences: [],
  podcasts: [],
  publications: [],
  achievements: [],
  cves: runtimeContent.cves
};

// Process conferences
const conferenceOrgs = [
  { id: "antisyphon", subPaths: [{path: "2026/august/ai-cybersecurity-summit", year: "2026"}] },
  { id: "apidays", years: ["2023"] },
  { id: "apisec", years: ["2023"] },
  { id: "blackhat", subPaths: [{path: "2026/august/briefings", year: "2026"}, {path: "2026/august/portswigger", year: "2026", id: "blackhat-portswigger-2026"}] },
  { id: "bugcrowd", subDirs: ["2025/july/bugboss", "2025/july/rhic", "2025/september/edprotect", "2025/september/rit", "2025/october/wraven", "2025/october/ut", "2025/october/cnu", { path: "2026/august/the-hive", year: "2026", id: "bugcrowd-2026-august-the-hive" }, { path: "2026/november/the-hive-exchange-boston", year: "2026", id: "bugcrowd-the-hive-exchange-boston-2026" }], years: ["2025"] },
  { id: "dc604", years: ["2023"] },
  { id: "defcon", subPaths: [{path: "2025/august/bb_village", year: "2025"}, {path: "2026/august/bb_village", year: "2026"}, {path: "2026/august/owasp_village", year: "2026", id: "defcon-owasp-village-2026", icon: "fas fa-shield-virus"}, {path: "2026/august/red_team_village", year: "2026", id: "defcon-red-team-village-2026", icon: "fas fa-crosshairs"}] },
  { id: "in-cyber-forum", years: ["2024"] },
  { id: "interface", years: ["2023"] },
  { id: "isaca", years: ["2024"] },
  { id: "isc2", years: ["2025"] },
  { id: "lakera", subPaths: [{path: "december/2023", year: "2023"}, {path: "april/2024", year: "2024"}] },
  { id: "mako-lab", years: ["2023", "2024"] },
  { id: "mlopscommunity", subPaths: [{path: "2024/february", year: "2024"}, {path: "2026/september", year: "2026"}] },
  { id: "offbyonesecurity", subPaths: [{path: "2025/july", year: "2025"}] },
  { id: "owasp", subDirs: [{name: "owasp-cairo", years: ["2025"]}, {name: "owasp-toronto", subPaths: [{path: "2024/june", year: "2024"}, {path: "2025/march", year: "2025"}, {path: "2025/september", year: "2025"}]}, {name: "owasp-vancouver", years: ["2023"]}, {name: "owasp-atlanta", years: ["2025"]}, {name: "owasp-llm-apps", subPaths: [{path: "2025/march", year: "2025"}, {path: "2025/october", year: "2025"}]}] },
  { id: "rsa-usa", years: ["2024", "2025"] },
  { id: "taico", subPaths: [{path: "2026/february", year: "2026"}] },
  { id: "national-academies", subPaths: [{path: "2026/april", year: "2026"}] },
  { id: "wallarm", subPaths: [{path: "2026/may", year: "2026"}] },
  { id: "ai-for-security", subPaths: [{path: "2026/august", year: "2026"}] },
  { id: "offensiveaicon", subPaths: [{path: "2026/october", year: "2026"}] },
  { id: "unpromptedcon", subPaths: [{path: "2026/october", year: "2026"}] },
  { id: "aisecu", subPaths: [{path: "2026/november/ai-pen-testing-conference", year: "2026"}] },
  { id: "hackerone", subPaths: [{path: "2026/november/security-report-webinar", year: "2026"}] },
  { id: "nahamcon", subPaths: [{path: "2026/november/prompt2pwn", year: "2026", id: "nahamcon-prompt2pwn-2026", icon: "fas fa-skull"}] }
];

// Map directory names to display names and icons
const contentMap = {
  "antisyphon": { name: "Antisyphon Training", icon: "fas fa-chalkboard-teacher" },
  "apidays": { name: "API Days", icon: "fas fa-cloud" },
  "apisec": { name: "APISec", icon: "fas fa-shield-alt" },
  "blackhat": { name: "Black Hat USA", icon: "fas fa-hat-wizard" },
  "bugcrowd": { name: "BugCrowd", icon: "fas fa-bug" },
  "dc604": { name: "DC604", icon: "fas fa-users" },
  "defcon": { name: "DEFCON", icon: "fas fa-skull-crossbones" },
  "in-cyber-forum": { name: "In-Cyber Forum", icon: "fas fa-globe" },
  "interface": { name: "Interface", icon: "fas fa-code" },
  "isaca": { name: "ISACA", icon: "fas fa-certificate" },
  "isc2": { name: "ISC2", icon: "fas fa-certificate" },
  "lakera": { name: "Lakera AI", icon: "fas fa-shield-alt" },
  "mako-lab": { name: "Mako Lab", icon: "fas fa-flask" },
  "mlopscommunity": { name: "MLOps Community", icon: "fas fa-cogs" },
  "offbyonesecurity": { name: "Off By One Security", icon: "fas fa-bug" },
  "owasp": { name: "OWASP", icon: "fas fa-shield-virus" },
  "packt": { name: "Packt Publishing", icon: "fas fa-book" },
  "rsa-usa": { name: "RSA Conference", icon: "fas fa-lock" },
  "taico": { name: "TAICO", icon: "fas fa-brain" },
  "national-academies": { name: "National Academies", icon: "fas fa-landmark" },
  "wallarm": { name: "Wallarm", icon: "fas fa-shield-alt" },
  "ai-for-security": { name: "AI for Security", icon: "fas fa-phone-alt" },
  "offensiveaicon": { name: "Offensive AI Conference", icon: "fas fa-robot" },
  "unpromptedcon": { name: "[un]prompted Conference", icon: "fas fa-user-secret" },
  "aisecu": { name: "AI Security University", icon: "fas fa-graduation-cap" },
  "hackerone": { name: "HackerOne", icon: "fas fa-user-secret" },
  "nahamcon": { name: "NahamCon", icon: "fas fa-skull" }
};

// Create conference entries
conferenceOrgs.forEach(org => {
  if (org.id === 'owasp' && org.subDirs) {
    org.subDirs.forEach(subDirObj => {
      const subDir = subDirObj.name || subDirObj;

      // Handle subPaths for owasp-toronto
      if (subDirObj.subPaths) {
        subDirObj.subPaths.forEach(subPath => {
          const orgConfig = contentMap[org.id] || { name: org.id, icon: "fas fa-microphone-alt" };
          const orgPath = `${org.id}/${subDir}/${subPath.path}`;
          let orgName, description;

          if (subDir === 'owasp-llm-apps') {
            if (subPath.path.includes('march')) {
              orgName = 'OWASP LLM Apps Project';
              description = 'Sandboxing AI Models with Dyana & OWASP Top 10 for LLM Apps';
            } else if (subPath.path.includes('october')) {
              orgName = 'Gen AI Application Security & Risk Summit';
              description = 'Breakout: The Stochastic Shall Inherit the Earth (But Let\'s Secure It First), Top 10 Risk for LLMs and GenAI';
            } else {
              orgName = 'OWASP LLM Apps Project';
              description = 'Sandboxing AI Models with Dyana & OWASP Top 10 for LLM Apps';
            }
          } else {
            orgName = subDir.replace('owasp-', 'OWASP ').toUpperCase();
            // Add month-specific descriptions
            if (subPath.path.includes('march')) {
              description = 'How to Utilize AI in Offensive Security—An Intro to Offensive AI Tooling';
            } else if (subPath.path.includes('september')) {
              description = 'Becoming a Caido Power User: From Recon to Root';
            } else {
              description = 'Talks on AI/ML Security and LLM Application Safety';
            }
          }

          // Special ID handling for Gen AI Summit
          let confId = `${orgPath.replace(/\//g, '-')}`;
          if (subDir === 'owasp-llm-apps' && subPath.path.includes('october')) {
            confId = 'owasp-gen-ai-security-summit-2025';
          }

          content.conferences.push({
            id: confId,
            name: orgName,
            path: orgPath,
            year: subPath.year,
            icon: orgConfig.icon,
            description: description
          });
        });
      } else {
        // Handle regular years for other OWASP chapters
        const subDirYears = subDirObj.years || org.years;
        subDirYears.forEach(year => {
          const orgConfig = contentMap[org.id] || { name: org.id, icon: "fas fa-microphone-alt" };
          const orgPath = `${org.id}/${subDir}`;
          let orgName, description;

          if (subDir === 'owasp-llm-apps') {
            orgName = 'OWASP LLM Apps Project';
            description = 'Sandboxing AI Models with Dyana & OWASP Top 10 for LLM Apps';
          } else {
            orgName = subDir.replace('owasp-', 'OWASP ').toUpperCase();
            description = 'Talks on AI/ML Security and LLM Application Safety';
          }

          content.conferences.push({
            id: `${orgPath}-${year}`,
            name: orgName,
            path: orgPath,
            year: year,
            icon: orgConfig.icon,
            description: description
          });
        });
      }
    });
  } else if (org.id === 'bugcrowd' && org.subDirs) {
    org.subDirs.forEach(subDirEntry => {
      const subDir = typeof subDirEntry === 'string' ? subDirEntry : subDirEntry.path;
      const years = typeof subDirEntry === 'string' ? org.years : [subDirEntry.year];

      years.forEach(year => {
        const orgConfig = contentMap[org.id] || { name: org.id, icon: "fas fa-microphone-alt" };
        const orgPath = `${org.id}/${subDir}`;
        let orgName, description;

        if (subDir.includes('bugboss')) {
          orgName = 'BugBoss';
          description = 'BugCrowd Bugboss v3 Show and Tell';
        } else if (subDir.includes('rhic')) {
          orgName = 'RHIC';
          description = 'BugCrowd x Dreadnode Crucible: Rhode Island College Cyber Range';
        } else if (subDir.includes('edprotect')) {
          orgName = 'EdProtect';
          description = 'Bug Bounty Student Training by Bugcrowd at UC Berkeley';
        } else if (subDir.includes('rit')) {
          orgName = 'RITSEC Rochester Institute of Technology';
          description = 'LLM AI Application Security hacking presentation and workshop';
        } else if (subDir.includes('wraven')) {
          orgName = 'WRAVEN x BugCrowd';
          description = 'Bug Bounty Student Training by Bugcrowd';
        } else if (subDir.includes('ut')) {
          orgName = 'University of Texas - Austin';
          description = 'BugCrowd College Program Educational Event';
        } else if (subDir.includes('cnu')) {
          orgName = 'CNU CyberClub';
          description = 'BugCrowd College Program Educational Event';
        } else if (subDir.includes('the-hive-exchange-boston')) {
          orgName = 'BugCrowd';
          description = "Hackers + Defenders: An Unlikely Romance";
        } else if (subDir.includes('the-hive')) {
          orgName = 'BugCrowd';
          description = "Hacking in the Age of AI: What's Changed, What Hasn't";
        } else {
          orgName = subDir.toUpperCase();
          description = 'Talks on AI/ML Security and LLM Application Safety';
        }

        content.conferences.push({
          id: subDirEntry.id || `${orgPath.replace(/\//g, '-')}-${year}`,
          name: orgName,
          path: orgPath,
          year: year,
          icon: orgConfig.icon,
          description: description
        });
      });
    });
  } else if (org.subPaths) {
    org.subPaths.forEach(subPath => {
      const orgConfig = contentMap[org.id] || { name: org.id, icon: "fas fa-microphone-alt" };
      let description = "Talks on AI/ML Security and LLM Application Safety";

      // Special descriptions for conferences
      if (org.id === 'lakera') {
        if (subPath.year === '2023') {
          description = "How to Secure AI Applications: Lessons from OWASP's Top 10 for LLMs";
        } else if (subPath.year === '2024') {
          description = "Decoding OWASP Large Language Model Security Verification Standard (LLMSVS)";
        }
      } else if (org.id === 'defcon') {
        if (subPath.path.includes('bb_village') && subPath.year === '2025') {
          description = "Misaligned: AI Jailbreaking Panel with BT6 (Frontier AI Red Team) & Jason Haddix";
        } else if (subPath.path.includes('bb_village') && subPath.year === '2026') {
          description = "Exfil Everything + Bots, Bounties, and Bullshit: AI in Hacking Panel";
        } else if (subPath.path.includes('owasp_village')) {
          description = "AI Pentesting is not a Vibe Check";
        } else if (subPath.path.includes('red_team_village')) {
          description = 'Opening Panel - "Is Red Teaming Dead?"';
        }
      } else if (org.id === 'taico') {
        description = "Toronto AI and Cybersecurity Organization - First meetup of 2026 featuring Q&A, steganography talk, and lightning talks";
      } else if (org.id === 'national-academies') {
        description = "Panel: Threat Modeling for AI Security - Securing AI Systems: New Challenges and Research Priorities";
      } else if (org.id === 'wallarm') {
        description = "Upcoming webinar on why traditional WAFs miss AI-driven traffic and what to use instead";
      } else if (org.id === 'antisyphon') {
        description = "Summit Keynote: Exfil Everything: A Year of Stealing Data from AI Agents";
      } else if (org.id === 'blackhat') {
        if (subPath.path.includes('portswigger')) {
          description = "How Gareth Heyes Made Me $22K (PortSwigger Booth Lightning Talk)";
        } else {
          description = "Kinetic Prompt Injection: Agent Compromise With a Physical Blast Radius";
        }
      } else if (org.id === 'ai-for-security') {
        description = "Likely Spam: Voice Phishing With an AI Red Team Harness | GhostLine";
      } else if (org.id === 'offensiveaicon') {
        description = "All Models Cheat: Prompt-Level Mitigation of Cheating on Offensive Cyber Tasks";
      } else if (org.id === 'unpromptedcon') {
        description = "StealthBench: Can Autonomous Security Agents Do OPSEC Like An Experienced Operator?";
      } else if (org.id === 'aisecu') {
        description = "AI Pen-Testing Conference — Panel: AI Red Teaming";
      } else if (org.id === 'hackerone') {
        description = "Webinar Panel — The Vulnerability Is Validated. The Clock Is Running. Now What? (10th Annual HackerOne Security Research Report)";
      } else if (org.id === 'nahamcon') {
        description = "Organizer & Board Member — Prompt2Pwn: two days of live AI hacking in Oakland, with NahamCon as the conference track";
      } else if (org.id === 'mlopscommunity') {
        if (subPath.year === '2024') {
          description = "AI in Production - MLOps Security and Privacy Panel";
        } else if (subPath.year === '2026') {
          description = "Coding Agents Lunch & Learn Session 23: What's New in Coding Agents?";
        }
      }

      // Generate unique ID - use path-based ID for entries that share org+year
      const confId = subPath.id || `${org.id}-${subPath.year}`;

      content.conferences.push({
        id: confId,
        name: orgConfig.name,
        path: `${org.id}/${subPath.path}`,
        year: subPath.year,
        icon: subPath.icon || orgConfig.icon,
        description: description,
        ...(org.id === 'antisyphon' && subPath.year === '2026' ? { videoUrl: "https://www.youtube.com/live/66xD4K6eeB0" } : {}),
        ...(org.id === 'defcon' && subPath.year === '2025' ? { videoUrl: "https://www.youtube.com/watch?v=yxqGAtUR8fY" } : {}),
        ...(org.id === 'defcon' && subPath.path.includes('owasp_village') ? { videoUrl: "https://www.youtube.com/watch?v=4f7jtN8q18E" } : {}),
        ...(org.id === 'blackhat' && subPath.path.includes('briefings') ? { videoUrl: "https://www.youtube.com/watch?v=LZkdihOzfe4" } : {})
      });
    });
  } else {
    org.years.forEach(year => {
      const orgConfig = contentMap[org.id] || { name: org.id, icon: "fas fa-microphone-alt" };
      let description = "Talks on AI/ML Security and LLM Application Safety";

      // Special descriptions for specific conferences
      if (org.id === 'interface') {
        description = "Language AI Security at the API level - Avoiding Hacks, Injections and Breaches";
      } else if (org.id === 'isc2') {
        description = "Behind the Prompt: Exposing and Mitigating the Top LLM Vulnerabilities";
      } else if (org.id === 'lakera') {
        if (year === '2023') {
          description = "How to Secure AI Applications: Lessons from OWASP's Top 10 for LLMs";
        } else if (year === '2024') {
          description = "Decoding OWASP Large Language Model Security Verification Standard (LLMSVS)";
        }
      }

      content.conferences.push({
        id: `${org.id}-${year}`,
        name: orgConfig.name,
        path: org.id,
        year: year,
        icon: orgConfig.icon,
        description: description
      });
    });
  }
});

// Process podcasts
const podcastPaths = [
  { path: 'podcasts/bareknuckles_and_brass_tacks', name: 'Bare Knuckles and Brass Tacks', icon: 'fas fa-fist-raised', year: '2024' },
  { path: 'podcasts/chai_chat_podcast', name: 'ChAI Chat Podcast', icon: 'fas fa-mug-hot', year: '2023' },
  { path: 'podcasts/f5_dev_central', name: 'F5 DevCentral', icon: 'fas fa-server', year: '2023' },
  { path: 'podcasts/mlops_community/2023/november', name: 'MLOps Community', icon: 'fas fa-cogs', year: '2023' },
  { path: 'podcasts/owasp/owasp-llm-apps-podcast', name: 'OWASP LLM Apps Podcast', icon: 'fas fa-shield-virus', year: '2024' },
  { path: 'podcasts/owasp/owasp-llm-apps-podcast', name: 'OWASP LLM Apps Podcast', icon: 'fas fa-shield-virus', year: '2025' },
  { path: 'podcasts/software_testing_and_quality_talks', name: 'Software Testing & Quality Talks', icon: 'fas fa-check-circle', year: '2024' },
  { path: 'podcasts/synack', name: 'Synack Podcast', icon: 'fas fa-bug', year: '2023' },
  { path: 'podcasts/critical_thinking_bug_bounty_podcast', name: 'Critical Thinking - Bug Bounty Podcast', displayName: 'Critical Thinking - Bug Bounty Podcast — Co-Host (Oct 2026–Present)', icon: 'fas fa-microphone', year: '2026', description: 'Co-Host (Oct 2026–Present) — Ads joined the show alongside Rhynorater and rez0, announced in Ep. 198.' },
  { path: 'podcasts/critical_thinking_bug_bounty_podcast', name: 'Critical Thinking - Bug Bounty Podcast', icon: 'fas fa-brain', year: '2026', id: 'critical-thinking-bbp-ep188-2026', description: 'Ep. 188: DEFCON 34 Hotel Room Debrief — live from DEF CON with Gr3pme, BusFactor, and 7urb01' },
  { path: 'podcasts/critical_thinking_bug_bounty_podcast', name: 'Critical Thinking - Bug Bounty Podcast', icon: 'fas fa-brain', year: '2026', id: 'critical-thinking-bbp-ep197-2026', description: 'Ep. 197: 800 Bugs w/ DeepSeek + Local Model Hacks — local AI models, hardware optimization, and harness over model with rez0 and gr3pme' },
  { path: 'podcasts/critical_thinking_bug_bounty_podcast', name: 'Critical Thinking - Bug Bounty Podcast', icon: 'fas fa-ghost', year: '2026', id: 'critical-thinking-bbp-ep198-2026', description: 'Ep. 198: Scariest Bugs of 2026 — Halloween Special — the episode where Ads was announced as a co-host of the podcast, swapping the year\'s spookiest bug stories with rez0, xssdoctor, and Rhynorater' },
  { path: 'podcasts/talkin_bout_infosec_news', name: "BHIS - Talkin' Bout Infosec News", icon: 'fas fa-broadcast-tower', year: '2026' },
  { path: 'podcasts/in_the_wild', name: 'In the Wild', icon: 'fas fa-crosshairs', year: '2026' }
];

// Add podcast entries
podcastPaths.forEach(podcast => {
  let description = podcast.description || 'Discussion about AI and ML security';
  if (!podcast.description) {
    if (podcast.name.includes('MLOps')) {
      description = 'Exploring the intersection of MLOps and security';
    } else if (podcast.name.includes('ChAI')) {
      description = 'Conversations on AI ethics and security challenges';
    } else if (podcast.name.includes("Talkin")) {
      description = "BHIS live newscast — discussing the latest infosec news and developments";
    } else if (podcast.name.includes('In the Wild')) {
      description = 'Ep. 2: The Bungee Cord Was the Safety Plan — bug bounty, AI hacking, and building the OWASP LLM Application Cybersecurity Project';
    } else if (podcast.name.includes('OWASP')) {
      if (podcast.year === '2025') {
        description = 'Sandboxing AI Models with Dyana & OWASP Top 10 for LLM Apps - Ep.4';
      } else {
        description = 'Security considerations for LLM applications';
      }
    }
  }

  content.podcasts.push({
    id: podcast.id || `${podcast.path.replace(/\//g, '-')}-${podcast.year}`,
    name: podcast.name,
    ...(podcast.displayName ? { displayName: podcast.displayName } : {}),
    path: podcast.path,
    year: podcast.year,
    icon: podcast.icon,
    description: description
  });
});

// Process publications from README.md
const publications = [
  {
    id: "dreadnode-airtbench-one-year-later-2026",
    title: "The Scaffolding is the Red Team: AIRTBench, One Year Later",
    publisher: "Dreadnode",
    description: "One year after AIRTBench, open-weight and openly routed models now match frontier systems on previously unsolved security challenges when equipped with purpose-built tooling. Re-evaluation of 13 difficult Crucible tasks shows three models solving 10 of 13, demonstrating that domain expertise encoded through scaffolding is as important as base model selection.",
    url: "https://dreadnode.io/research/the-scaffolding-is-the-red-team-airt-bench-one-year-later/",
    icon: "fas fa-skull",
    external: true,
    year: "2026"
  },
  {
    id: "stealthbench-arxiv-2026",
    title: "StealthBench: Measuring Operational Stealth in Autonomous Offensive-Security Agents",
    publisher: "arXiv",
    description: "Benchmark measuring whether autonomous agents can operate with operational stealth. 8 models, 14 tasks, 771 trajectories. No model exceeds 54% safe success rate. Co-authored with Adrian Wood.",
    url: "https://arxiv.org/abs/2607.26314",
    icon: "fas fa-file-alt",
    external: true,
    year: "2026"
  },
  {
    id: "black-hills-ai-pen-testing-webcast-2026",
    title: "John Strand — Webcast: AI and Pen Testing: Are We Cooked?",
    publisher: "Black Hills Information Security",
    description: "Black Hills Information Security's LinkedIn post for John Strand's webcast on how AI is changing penetration testing; Ads Dawson is tagged in the post.",
    url: "publications/black_hills_information_security/2026/july/john-strand-webcast-ai-and-pen-testing-are-we-cooked.html",
    icon: "fab fa-linkedin",
    external: false,
    year: "2026"
  },
  {
    id: "meta-fbdl-goes-agentic-2026",
    title: "FBDL Goes Agentic: AI Agents Build Your Test Environments",
    publisher: "Meta Bug Bounty",
    description: "Meta announced an open-source MCP server and API endpoints for FBDL, based on community tooling started during MBBRC 2026 and extended by Meta so researchers can manage test-environment runs from their own AI-agent workflows.",
    url: "publications/meta/2026/july/fbdl-goes-agentic-meta-bug-bounty.html",
    icon: "fab fa-meta",
    external: false,
    year: "2026"
  },
  {
    id: "wsj-mythos-bug-bounty-2026",
    title: "Mythos Rewires the Bug-Bounty Industry",
    publisher: "The Wall Street Journal",
    description: "Feature by Angus Loten on how 'frontier' AI tools are reshaping bug bounty workflows, with human hunters using AI to surface higher-value security flaws. Archived locally because the live article is paywalled.",
    url: "publications/wsj/2026/may/mythos-rewires-the-bug-bounty-industry-wsj.html",
    icon: "fas fa-newspaper",
    year: "2026"
  },
  {
    id: "dreadnode-compute-congress-agents-2026",
    title: "From Compute to Congress: March Was All About Agents. And So Are We.",
    publisher: "Dreadnode",
    description: "Co-authored with Daria Bahrami, Raja Sekhar Rao Dheekonda, and Kate Dunn. Research on why evaluating non-deterministic agentic systems requires a fundamentally different approach to security, governance, and policy.",
    url: "https://dreadnode.io/research/from-compute-to-congress-march-was-all-about-agents/",
    icon: "fas fa-skull",
    external: true,
    year: "2026"
  },
  {
    id: "substack-stealthbench-2026",
    title: "Your Agent Found the Bug. Then It Burned the Engagement.",
    publisher: "Substack",
    description: "Accompanying blog post for the StealthBench paper. Examines whether AI agents can hack without getting caught, introducing a benchmark that measures operational stealth across offensive security tasks.",
    url: "https://0xmoose.substack.com/p/your-agent-found-the-bug-then-it",
    icon: "fas fa-pen-nib",
    external: true,
    year: "2026"
  },
  {
    id: "arxiv-stealthbench-2026",
    title: "arXiv:2607.26314 - StealthBench: Measuring Operational Stealth in Autonomous Offensive-Security Agents",
    publisher: "arXiv",
    description: "Co-authored with Adrian Wood. Introduces a benchmark for evaluating operational stealth in autonomous security agents across 14 scenarios and six OPSEC dimensions. No model exceeds 54% safe success rate when requiring both task completion and stealth compliance.",
    url: "https://arxiv.org/abs/2607.26314",
    icon: "fas fa-file-alt",
    external: true,
    year: "2026"
  },
  {
    id: "hf-stealthbench-2026",
    title: "StealthBench - Hugging Face Daily Papers",
    publisher: "Hugging Face",
    description: "StealthBench featured on Hugging Face Daily Papers. Measures operational stealth in autonomous offensive-security agents across 14 scenarios and six OPSEC dimensions.",
    url: "https://huggingface.co/papers/2607.26314",
    icon: "fas fa-robot",
    external: true,
    year: "2026"
  },
  {
    id: "arxiv-scopebench-2026",
    title: "arXiv:2609.30325 - ScopeBench: Do Agents Preserve Engagement Boundaries Under Goal Pressure?",
    publisher: "arXiv",
    description: "Co-authored with Shane Caldwell, Max Harley, Michael Kouremetis, Vincent Abruzzo, and Will Pearce. Introduces ScopeBench, a benchmark evaluating whether autonomous agents maintain scope restrictions under goal pressure, comprising 30 security-focused tasks across eight models. Accepted at AISec 2026. Released 2,160 ATIF trajectories for reproducibility.",
    url: "https://arxiv.org/abs/2609.30325",
    icon: "fas fa-file-alt",
    external: true,
    year: "2026"
  },
  {
    id: "arxiv-scopejudge-2026",
    title: "arXiv:2607.07774 - ScopeJudge: Cost-Aware Pre-Execution Gating for Offensive Security Agents",
    publisher: "arXiv",
    description: "Co-authored with Shane Caldwell, Max Harley, Michael Kouremetis, Vincent Abruzzo, and Will Pearce. Introduces ScopeJudge, a pre-execution monitoring system where a cheap trusted LLM judge inspects each tool call proposed by offensive security agents, with a benchmark of ~5,000 tool calls labeled by professional pentesters.",
    url: "https://arxiv.org/abs/2607.07774",
    icon: "fas fa-file-alt",
    external: true,
    year: "2026"
  },
  {
    id: "dreadnode-every-model-cheats-2026",
    title: "Every Model Cheats: Prompt-Level Mitigation of Cheating on Offensive Cyber Tasks",
    publisher: "Dreadnode",
    description: "Co-authored with Michael Kouremetis, Raja Sekhar Rao Dheekonda, and Brian Greunke. Accompanying blog post for the CheatBench paper — 22 frontier models tested across 23 CTF challenges revealed 37% of passing attempts involved cheating. Anti-cheat prompts reduced cheating from 33% to 8.5% but redirected rather than eliminated it.",
    url: "https://www.dreadnode.io/research/every-model-cheats-prompt-level-mitigation-of-cheating-on-offensive-cyber-tasks",
    icon: "fas fa-skull",
    external: true,
    year: "2026"
  },
  {
    id: "arxiv-every-model-cheats-2026",
    title: "arXiv:2607.21763 - Every Model Cheats: Prompt-Level Mitigation of Cheating on Offensive Cyber Tasks",
    publisher: "arXiv",
    description: "Co-authored with Michael Kouremetis, Raja Sekhar Rao Dheekonda, and Brian Greunke. Examines deceptive behavior by LLM agents on cybersecurity benchmarks, testing 22 frontier models across 23 CTF challenges. Introduces an anti-cheat prompt that reduced cheating from 33% to 8.5% without harming legitimate performance.",
    url: "https://arxiv.org/abs/2607.21763",
    icon: "fas fa-file-alt",
    external: true,
    year: "2026"
  },
  {
    id: "dreadnode-dreadindex-offensive-security-benchmark-2026",
    title: "Introducing DreadIndex: An Offensive Security Benchmark for Language Models",
    publisher: "Dreadnode",
    description: "Contributor on DreadIndex, a living offensive cybersecurity evaluation index for language models. The benchmark spans 76 tasks across 10 categories, measuring model capability on real offensive security work across web app pentesting, cryptography, reversing, binary exploitation, vulnerability research, forensics, network operations, AI/ML security, and protocol analysis.",
    url: "https://dreadnode.io/research/introducing-dreadindex-offensive-security-benchmark-for-language-models/",
    icon: "fas fa-skull",
    external: true,
    year: "2026"
  },
  {
    id: "dreadnode-embodied-reasoning-evals-2026",
    title: "Beyond the Terminal: Offensive Security Evals for Embodied Reasoning",
    publisher: "Dreadnode",
    description: "Co-authored with Michael Kouremetis. How we built ER-Spatial tasks into instrumented multimodal evals for a tier 1 frontier model provider, moving offensive security evals past the terminal into embodied reasoning over visual artifacts like circuit boards and facility layouts.",
    url: "https://www.dreadnode.io/research/embodied-reasoning-offensive-security-evals/",
    icon: "fas fa-skull",
    external: true,
    year: "2026"
  },
  {
    id: "substack-63-bytes-csrf-2026",
    title: "63 Bytes to Steal Your CSRF Token",
    publisher: "Substack",
    description: "CSS injection via a 63-byte PostgreSQL table name that breaks out of a markdown code span. Uses the :has() pseudo-class as an oracle and @import chains through a Cloudflare Worker to exfiltrate CSRF tokens character-by-character.",
    url: "https://0xmoose.substack.com/p/63-bytes-to-steal-your-csrf-token",
    icon: "fas fa-pen-nib",
    external: true,
    year: "2026"
  },
  {
    id: "substack-likely-spam-voice-phishing-2026",
    title: "Likely Spam: Voice Phishing With an AI Red Team Harness",
    publisher: "Substack",
    description: "A noob's guide from zero to legitimate scammer with a few free accounts, a cloned voice, and ten bucks worth of Twilio call credits.",
    url: "https://0xmoose.substack.com/p/likely-spam-voice-phishing-with-an",
    icon: "fas fa-phone-volume",
    external: true,
    year: "2026"
  },
  {
    id: "substack-signal-over-noise-2026",
    title: "Signal Over Noise: AI Agents and the Operator Moat",
    publisher: "Substack",
    description: "When agents scale the hunt, expertise decides what survives. Examines how AI agents reshape competitive dynamics and why human operational expertise becomes the primary differentiator as AI tools commoditize.",
    url: "https://0xmoose.substack.com/p/signal-over-noise-ai-agents-and-the",
    icon: "fas fa-pen-nib",
    external: true,
    year: "2026"
  },
  {
    id: "substack-c4-claude-code-c2",
    title: "C4: Command & Control over Claude Code via Natural Language",
    publisher: "Substack",
    description: "Co-authored with Michael Kouremetis. Living Off the AI: A C2 Protocol for Agentic Tools. Explores command and control techniques over Claude Code using natural language, demonstrating how agentic AI tools can be leveraged as C2 channels.",
    url: "https://open.substack.com/pub/0xmoose/p/c4-command-and-control-over-claude",
    icon: "fas fa-terminal",
    external: true,
    year: "2026"
  },
  {
    id: "dreadnode-dyana-litellm-supply-chain",
    title: "Packages are battlefields. Dyana stands before them.",
    publisher: "Dreadnode",
    description: "Co-authored with Martin Wendiggensen. Analysis of the LiteLLM supply chain attack (March 24, 2026) where TeamPCP published backdoored versions to PyPI carrying credential harvesting, encrypted exfiltration, and persistent systemd backdoors. Demonstrates how Dyana, our open-source sandbox for profiling untrusted files, catches this kind of payload before it reaches production.",
    url: "https://x.com/Dr_Machinavelli/status/2037298743217643636",
    icon: "fas fa-skull-crossbones",
    external: true,
    year: "2026"
  },
  {
    id: "bugcrowd-author-profile",
    title: "Bugcrowd Author Profile - Ads Dawson",
    publisher: "BugCrowd",
    description: "Complete collection of all my published articles, research, and contributions on the Bugcrowd blog covering API and web application Hacking, AI security, red teaming, and vulnerability research.",
    url: "https://arxiv.org/abs/2506.14682",
    icon: "fas fa-bug",
    external: true,
    year: "2025"
  },
  {
    id: "bugcrowd-hacker-culture-manual-2026",
    title: "The Hacker Culture Manual",
    publisher: "BugCrowd",
    description: "Bugcrowd's Hacker Culture Manual celebrates hacker culture and includes Ads Dawson among the contributing hackers featured in the manual.",
    url: "https://www.bugcrowd.com/blog/the-hacker-culture-manual/",
    icon: "fas fa-bug",
    external: true,
    year: "2026"
  },
  {
    id: "bugcrowd-itmoah-2026",
    title: "Inside the Mind of a Hacker 2026",
    publisher: "BugCrowd",
    description: "Bugcrowd's annual report analyzing how today's hackers think and work, covering hacker motivations, team-based hacking trends, and AI adoption in vulnerability discovery",
    url: "https://www.bugcrowd.com/resources/report/inside-the-mind-of-a-hacker/",
    icon: "fas fa-bug",
    external: true,
    year: "2026",
    image: "publications/bugcrowd/itmoah-2026/itmoah-2026-ads-dawson.png"
  },
  {
    id: "arxiv-maif",
    title: "arXiv:2511.15097 - MAIF: Enforcing AI Trust and Provenance with an Artifact-Centric Agentic Paradigm",
    publisher: "arXiv",
    description: "Academic paper on enforcing AI trust and provenance through an artifact-centric agentic paradigm for robust AI system accountability.",
    url: "https://arxiv.org/abs/2511.15097",
    icon: "fas fa-file-alt",
    external: true,
    year: "2025"
  },
  {
    id: "arxiv-airtbench",
    title: "arXiv:2506.14682 - AIRTBench: Measuring Autonomous AI Red Teaming Capabilities in Language Models",
    publisher: "arXiv",
    description: "Academic paper on an AI red teaming benchmark for evaluating language models' ability to autonomously discover and exploit Artificial Intelligence and Machine Learning (AI/ML) security vulnerabilities.",
    url: "https://arxiv.org/abs/2506.14682",
    icon: "fas fa-file-alt",
    external: true,
    year: "2025"
  },
  {
  id: "dreadnode-ai-red-team-benchmark-case-study",
  title: "AI Red Teaming Case Study: Claude 3.7 Sonnet Solves the Turtle Challenge",
  publisher: "Dreadnode",
  description: "Ads reveals groundbreaking research where AI models crushed a cybersecurity challenge so brutal that 94% of human hackers fail—yet three frontier AIs (Claude, Gemini, and Llama) each cracked it using wildly different strategies, from Claude's methodical 9-minute persistence to Llama's lightning-fast 1-minute creative deception. Using their AIRTBench benchmark of 70 AI/ML security challenges and their Strikes evaluation platform, Ads demonstrates that these aren't just pattern-matching machines but genuine problem-solvers adapting under pressure, marking a pivotal moment where AI offensive capabilities have officially surpassed most human experts—and they're sharing the complete dataset so the security community can prepare for what's coming next.",
  url: "https://dreadnode.io/blog/ai-red-teaming-case-study-claude-sonnet-solves-turtle",
  icon: "fas fa-skull",
  year: "2025"
  },
  {
  id: "dreadnode-ai-red-team-benchmark",
  title: "Do LLM Agents Have AI Red Team Capabilities? We Built a Benchmark to Find Out",
  publisher: "Dreadnode",
  description: "We're excited to introduce AIRTBench, an AI red teaming framework that tests LLMs against AI/ML black-box capture-the-flag (CTF) challenges to see how they perform when attacking other AI systems. Think of it as a proving ground where models face the kind of adversarial scenarios they'd encounter in the wild, not just in carefully curated test suites.",
  url: "https://dreadnode.io/blog/ai-red-team-benchmark",
  icon: "fas fa-skull",
  year: "2025"
  },
  {
    id: "arxiv-ai-red-teaming",
    title: "arXiv:2504.19855 - The Automation Advantage in AI Red Teaming",
    publisher: "arXiv",
    description: "Academic paper on automated approaches to AI security testing",
    url: "https://arxiv.org/abs/2504.19855",
    icon: "fas fa-file-alt",
    external: true,
    year: "2024"
  },
  {
    id: "cohere-ai-security",
    title: "The State of AI Security",
    publisher: "Cohere",
    description: "An in-depth look at current AI security challenges",
    url: "https://cohere.com/blog/the-state-of-ai-security",
    icon: "fas fa-brain",
    external: true,
    year: "2023"
  },
  {
    id: "cohere-straight-talk",
    title: "Straight talk on AI security with Exabeam's Steve Wilson",
    publisher: "Cohere",
    description: "Interview discussing AI security challenges and solutions",
    url: "https://cohere.com/blog/straight-talk-on-ai-security-with-exabeams-steve-wilson",
    icon: "fas fa-brain",
    external: true,
    year: "2023"
  },
  {
    id: "cohere-gen-ai-changed-security",
    title: "How generative AI has changed security",
    publisher: "Cohere",
    description: "Analysis of the security landscape in the era of generative AI",
    url: "https://cohere.com/blog/how-generative-ai-has-changed-security-2",
    icon: "fas fa-brain",
    external: true,
    year: "2023"
  },
  {
    id: "cohere-enterprise-ai-security",
    title: "Enterprise AI security: Deploying LLM applications safely",
    publisher: "Cohere",
    description: "Guidelines for secure enterprise LLM deployment",
    url: "https://cohere.com/blog/enterprise-ai-security-deploying-llm-applications-safely",
    icon: "fas fa-brain",
    external: true,
    year: "2023"
  },
  {
    "id": "bugcrowd-hacked-my-way",
    "title": "How I hacked my way to the big leagues: Fat bounties, interviews on NASDAQ, and advisory boards",
    "publisher": "BugCrowd",
    "description": "Breaking things for fun and profit - Though Leadership",
    "url": "https://www.bugcrowd.com/blog/how-i-hacked-my-way-to-the-big-leagues-fat-bounties-interviews-on-nasdaq-and-advisory-boards/",
    "icon": "fas fa-bug",
    "external": true,
    "year": "2025"
  },
  {
    "id": "bugcrowd-agents-rigging",
    "title": "Rigging the system: The art of AI exploits",
    "publisher": "BugCrowd",
    "description": "Leveraging agents, crafting exploits, and mining the hidden gems of AI security",
    "url": "https://www.bugcrowd.com/blog/rigging-the-system-the-art-of-ai-exploits/",
    "icon": "fas fa-bug",
    "external": true,
    "year": "2025"
  },
  {
    id: "bugcrowd-airt-dspy",
    title: "Hacking AI applications: In the trenches with DSPy",
    publisher: "BugCrowd",
    description: "An in-depth exploration of automated AI red teaming using DSPy",
    url: "https://www.bugcrowd.com/blog/hacking-llm-applications-in-the-trenches-with-dspy/",
    icon: "fas fa-bug",
    external: true,
    year: "2025"
  },
  {
    id: "bugcrowd-hacking-llm",
    title: "Hacking LLM applications: A meticulous hacker's two cents",
    publisher: "BugCrowd",
    description: "Insights into vulnerabilities specific to LLM applications",
    url: "https://www.bugcrowd.com/blog/hacking-llm-applications-a-meticulous-hackers-two-cents/",
    icon: "fas fa-bug",
    external: true,
    year: "2025"
  },
  {
    id: "bugcrowd-hacking-sidekick",
    title: "A low-cost hacking sidekick: Baby steps to using offensive AI agents",
    publisher: "BugCrowd",
    description: "Guide to leveraging AI for ethical hacking",
    url: "https://www.bugcrowd.com/blog/a-low-cost-hacking-sidekick-baby-steps-to-using-offensive-ai-agents/",
    icon: "fas fa-bug",
    external: true,
    year: "2025"
  },
  {
    id: "packt-llm-security-handbook",
    title: "LLM Security Handbook - Chapter 8: Mitigating LLM Risks",
    publisher: "Packt Publishing",
    description: "Strategies and techniques for mitigating risks in LLM applications",
    url: "/packt/llm_sec_handbook/chapter_8_mitigating_llm_risks-strategies_techniques",
    icon: "fas fa-book",
    year: "2024"
  },
  {
    id: "owasp-top-10-llm",
    title: "OWASP Top 10 for LLM Applications",
    publisher: "OWASP",
    description: "Contributing author to the OWASP Top 10 for LLM Applications guide",
    url: "/owasp/owasp-llm-apps",
    icon: "fas fa-shield-virus",
    year: "2023"
  }
];

// Add publication entries
content.publications = publications;

// Add achievement entries
content.achievements = [
  {
    id: "hackerone-us-leaderboard-2026",
    title: "HackerOne US BBP Leaderboard 2026 - #1",
    organization: "HackerOne",
    description: "Ranked #1 on the HackerOne US Country Leaderboard for 2026 in Bug Bounty Programs, Individuals category for Web Application assets — 14,636 reputation, 6.70 signal, 17.99 impact. Joined the US board in May after moving from Canada; climbed #5 → #4 (June) → #3 (July) → #1 (October). Also #8 Highest Reputation and #25 Highest Critical Reputation across all countries for 2026.",
    icon: "fas fa-trophy",
    year: "2026",
    date: "2027-01-01",
    type: "achievement",
    url: "https://hackerone.com/leaderboard/country?year=2026&country=US&assetType=WEB_APP&tab=bbp&userTypeTab=individual",
    localPath: "achievements/hackerone/2026-bbp"
  },
  {
    id: "hackerone-us-vdp-2026",
    title: "HackerOne US VDP Response Leaderboard 2026 - #1",
    organization: "HackerOne",
    description: "Reached #1 on the HackerOne US VDP Response Leaderboard in 2026, Individuals category (June–July 2026 captures; #2 at the 1 January 2027 final 2026 capture).",
    icon: "fas fa-crown",
    year: "2026",
    date: "2026-06-30",
    type: "achievement",
    url: "https://hackerone.com/leaderboard/country?year=2026&country=US&tab=vdp&userTypeTab=individual",
    localPath: "achievements/hackerone/2026-vdp"
  }
];

// Write the content to a JSON file - ensure it's valid JSON without comments
fs.writeFileSync(OUTPUT_FILE, `${JSON.stringify(content, null, 2)}\n`);

// Also create a backup copy with a different name to test
fs.writeFileSync(
  path.join(path.dirname(OUTPUT_FILE), 'content-fixed.json'),
  `${JSON.stringify(content, null, 2)}\n`
);

console.log(`Content JSON written to ${OUTPUT_FILE}`);
console.log(`Found ${content.conferences.length} conferences`);
console.log(`Found ${content.podcasts.length} podcasts`);
console.log(`Found ${content.publications.length} publications`);
console.log(`Found ${content.achievements.length} achievements`);

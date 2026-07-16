// NZERU AI — Local Knowledge-Base Engine (No API Key Required)
// Replaces Gemini API with a keyword-matching engine powered by the site's own knowledge files.

function askAI(userMessage /*, chatHistory, domContext — kept for signature compatibility */) {
  return new Promise((resolve, reject) => {
    const q = userMessage.toLowerCase().trim();

    // ── Helper ────────────────────────────────────────────────────────────
    function has(...keywords) {
      return keywords.some(kw => q.includes(kw));
    }

    // ── REGISTRATION & APPLICATION ────────────────────────────────────────
    if (has("register", "enroll", "enrol", "apply", "application", "sign up", "admission", "admissions", "how do i join", "how to join")) {
      if (has("msce", "secondary", "igsce", "igcse", "school", "secondary school")) {
        return resolve(`📝 **MSCE / IGSCE Registration**

Registration is open from **1 June – 31 July 2026**.

Steps to apply:
1. Click "Apply Now" on the MSCE/IGSCE page
2. Review the Welcome & Disclaimer, then tick consent
3. Choose your programme (MSCE or IGSCE)
4. Fill in your personal & guardian details
5. Select exactly 6 compulsory subjects (+ optional extra subjects)
6. Review your invoice & confirm fees
7. Choose Pay Now or Pay Later
8. Download your Application PDF & Invoice, then send to **nzerueducationhub@gmail.com**`);
      }
      if (has("professional", "excel", "project", "research", "data", "proposal", "monitoring", "evaluation", "m&e")) {
        return resolve(`💼 **Professional Development Registration**

Steps to apply:
1. Click "Apply Now" on the Professional Development page
2. Choose your preferred course
3. Select learning mode: Live Sessions or Self-Paced
4. Fill in your personal details
5. Pay the flat fee of **MWK 50,000** per course
6. Download your application reference & submit

📌 A unique reference code (e.g. NZR-YYYYMMDD-XXXX) is generated on submission.`);
      }
      // Generic registration
      return resolve(`📝 **How to Register at NZERU**

We offer two registration pathways:

🎓 **Secondary School (MSCE / IGSCE)**
→ For Form 3 & 4 students preparing for national/Cambridge exams
→ Registration Period: 1 June – 31 July 2026

💼 **Professional Development Courses**
→ Short courses (3–6 weeks) for working professionals
→ Courses include: Excel, Research, M&E, Data Analysis, Proposal Writing, Project Management

Click the buttons below to go directly to the registration form you need.`);
    }

    // ── COURSES / SUBJECTS / PROGRAMMES ──────────────────────────────────
    if (has("course", "subject", "lesson", "class", "programme", "program", "what do you offer", "what do you teach", "study", "learn")) {
      if (has("msce", "secondary", "school", "form", "igsce", "igcse", "cambridge")) {
        return resolve(`📚 **MSCE / IGSCE Subjects Available**

**MSCE Programme:**
Mathematics, Biology, Physics, Chemistry, English, Geography, Agriculture, History, Computer Studies, Chichewa, Social Studies, Bible Knowledge

**IGSCE Programme (Year 9 – IGSCE Revision):**
Mathematics, Additional Mathematics, Physics, Chemistry, ICT, Psychology, Economics, English, Geography

📌 Students must select exactly **6 compulsory subjects**. Extra subjects can be added for MWK 10,000/month each.`);
      }
      if (has("professional", "excel", "research", "data", "proposal", "project", "m&e", "monitoring")) {
        return resolve(`💼 **Professional Development Courses**

All courses are **MWK 50,000 flat fee** each:

| Course | Duration |
|---|---|
| Microsoft Excel Training | 4 Weeks |
| Research Methodology | 6 Weeks |
| Monitoring & Evaluation | 5 Weeks |
| Data Analysis | 4 Weeks |
| Proposal Writing | 3 Weeks |
| Project Management | 6 Weeks |

🖥️ Available as **Live Sessions** or **Self-Paced** online learning.`);
      }
      return resolve(`📖 **Courses at NZERU Education Hub**

We offer two main study tracks:

🎓 **1. Online Secondary School (MSCE / IGSCE)**
Full subject coverage with live tutorials, e-library, revision guides & mock exams.

💼 **2. Professional Development Courses (6 courses)**
Short-term, career-focused certifications covering Excel, Research, M&E, Data Analysis, Proposal Writing, and Project Management.

Which one would you like to know more about?`);
    }

    // ── FEES / COST / PRICE / PAYMENT ─────────────────────────────────────
    if (has("fee", "fees", "cost", "price", "pay", "payment", "how much", "tuition", "charge", "mpamba", "airtel", "bank", "money")) {
      if (has("msce", "secondary", "school", "igsce", "igcse")) {
        return resolve(`💰 **MSCE / IGSCE Fees**

- **Core Package (6 compulsory subjects):** MWK 30,000 / month
- **Each Extra Subject:** MWK 10,000 / month

✅ Includes: Live tutorials, e-library, revision guides & exam evaluations.`);
      }
      if (has("professional", "excel", "research", "data", "proposal", "project", "m&e")) {
        return resolve(`💰 **Professional Course Fees**

- **Flat Fee:** MWK 50,000 per course
✅ Includes: Digital coursebook, assignments, instructor grading & Certificate of Completion.`);
      }
      if (has("mpamba", "airtel", "bank", "account", "transfer", "national bank", "standard bank")) {
        return resolve(`🏦 **Payment Channels**

📱 **TNM Mpamba:** 4234099 (Elizabeth Kadondo)
📱 **Airtel Money:** 413174 (Elizabeth Kadondo)
🏦 **Standard Bank:** 9100007669647 (Alinafe Lanjesi)
🏦 **National Bank:** 1008756232 (Elizabeth Kadondo)

After paying, upload your receipt screenshot in the registration form or email it to **nzerueducationhub@gmail.com**.`);
      }
      return resolve(`💰 **NZERU Fee Structure**

🎓 **Secondary School (MSCE/IGSCE):**
→ MWK 30,000/month for 6 subjects
→ MWK 10,000/month per extra subject

💼 **Professional Development:**
→ MWK 50,000 flat fee per course

🏦 **Payment Channels:**
TNM Mpamba · Airtel Money · Standard Bank · National Bank

You can choose **Pay Now** (upload receipt) or **Pay Later** (pay within 48 hours of applying).`);
    }

    // ── CONTACT / SUPPORT / WHATSAPP ──────────────────────────────────────
    if (has("contact", "support", "whatsapp", "phone", "call", "email", "reach", "speak", "talk", "help", "office")) {
      return resolve(`📞 **Contact NZERU Education Hub**

📱 **Phone / WhatsApp:** +265 998 727 733
📱 **Secondary Line:** +265 880 779 086
✉️ **Email:** nzerueducationhub@gmail.com
📍 **Location:** Blantyre, Malawi

Tap the WhatsApp button below to start a chat instantly 👇`);
    }

    // ── PORTAL / LOGIN / DASHBOARD ────────────────────────────────────────
    if (has("portal", "login", "dashboard", "student portal", "log in", "sign in", "account", "admin")) {
      return resolve(`🔐 **Student & Admin Portal**

The NZERU portal gives enrolled students and administrators access to:
- Course materials & schedules
- Assignment submissions
- Progress tracking
- Announcements

Click the button below to go to the portal login page 👇`);
    }

    // ── ABOUT / INFO / ORGANISATION ───────────────────────────────────────
    if (has("about", "who are you", "nzeru", "company", "organisation", "organization", "registered", "brn", "malawi", "what is nzeru")) {
      return resolve(`🏫 **About NZERU Education Hub**

NZERU Education Hub is a fully online educational institution based in **Blantyre, Malawi**, dedicated to providing quality, accessible education across Malawi and beyond.

We offer:
✅ Online Secondary School (MSCE & IGSCE)
✅ Professional Development Certifications

📜 **Business Registration:** BRN-JRSNMP6 (Duly registered in Malawi)
✉️ nzerueducationhub@gmail.com`);
    }

    // ── CERTIFICATE / COMPLETION ──────────────────────────────────────────
    if (has("certificate", "certification", "qualify", "qualification", "graduate", "completion")) {
      return resolve(`🏆 **Certificates at NZERU**

📜 **Professional Development:** A verifiable **Certificate of Completion** is awarded upon successfully finishing the course, including all assignments and instructor assessments.

🎓 **Secondary School (MSCE/IGSCE):** Students are prepared to sit the national MSCE exams (through MANEB) or Cambridge IGCSE exams independently.`);
    }

    // ── ONLINE / LEARNING MODE ────────────────────────────────────────────
    if (has("online", "live", "self-paced", "self paced", "remote", "virtual", "zoom", "mode", "how does it work", "how does class work")) {
      return resolve(`💻 **How Learning Works at NZERU**

All lessons are delivered **100% online** — no need to travel!

🎥 **Live Sessions:** Instructor-led classes at scheduled times via video conferencing
📁 **Self-Paced:** Access recorded lessons, materials & assignments anytime

📚 All students get access to:
- Video tutorials
- E-library textbooks & revision guides
- Mock examination papers
- Instructor feedback on assignments`);
    }

    // ── DURATION / HOW LONG ───────────────────────────────────────────────
    if (has("how long", "duration", "weeks", "months", "time", "period")) {
      return resolve(`⏱️ **Programme Durations**

🎓 **Secondary School (MSCE/IGSCE):**
Monthly subscription — enrol and attend term by term, sitting exams when ready.

💼 **Professional Development Courses:**
| Course | Duration |
|---|---|
| Microsoft Excel | 4 Weeks |
| Research Methodology | 6 Weeks |
| M&E | 5 Weeks |
| Data Analysis | 4 Weeks |
| Proposal Writing | 3 Weeks |
| Project Management | 6 Weeks |`);
    }

    // ── GREETING ──────────────────────────────────────────────────────────
    if (has("hi", "hello", "hey", "good morning", "good afternoon", "good evening", "greetings")) {
      return resolve(`👋 Hello! Welcome to NZERU Education Hub!

I'm your website assistant. I can help you with:
📝 Registration & Applications
📚 Courses & Subjects
💰 Fees & Payments
📞 Contact & Support
🔐 Student Portal

What would you like to know? You can also tap one of the suggested questions below.`);
    }

    // ── THANK YOU ─────────────────────────────────────────────────────────
    if (has("thank", "thanks", "thank you", "appreciate", "great", "perfect", "awesome")) {
      return resolve(`😊 You're very welcome! Is there anything else I can help you with?

If you have more questions, feel free to ask or tap one of the suggested topics below. We're happy to help! 🎓`);
    }

    // ── UNKNOWN QUESTION — Trigger WhatsApp fallback ──────────────────────
    reject(new Error("UNKNOWN_QUESTION"));
  });
}

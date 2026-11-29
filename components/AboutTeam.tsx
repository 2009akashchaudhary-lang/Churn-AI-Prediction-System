"use client";

import {
  Mail,
  Globe,
  GraduationCap,
  Users,
  Code2,
  Sparkles,
  ExternalLink,
  BrainCircuit,
  Building2,
  UserRound,
} from "lucide-react";

const team = [
  { name: "Akash Chaudhary", role: "Project Lead & Developer", lead: true },
  { name: "Shubhi Singh", role: "Project Lead", lead: true },
  { name: "Aditya Tiwari", role: "Project Team Member" },
  { name: "Kaartikay Singh", role: "Project Team Member" },
  { name: "Aditya Yadav", role: "Project Team Member" },
];

const socialLinks = [
  {
    label: "GitHub",
    detail: "Explore my projects",
    href: "https://github.com/2009akashchaudhary-lang",
    icon: Code2,
  },
  {
    label: "LinkedIn",
    detail: "Connect professionally",
    href: "https://www.linkedin.com/in/akash-chaudhary-557778388",
    icon: Users,
  },
  {
    label: "Email",
    detail: "Send me a message",
    href: "mailto:2009.akashchaudhary@gmail.com",
    icon: Mail,
  },
  {
    label: "Portfolio",
    detail: "Visit my personal website",
    href: "https://akash-portfolio-eta-five.vercel.app/#home",
    icon: Globe,
  },
];

export default function AboutTeam() {
  return (
    <div className="space-y-8 pb-8">
      <section className="relative isolate overflow-hidden rounded-3xl border border-orange-500/20 bg-[#11151c] p-6 md:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 -z-10 h-80 w-80 rounded-full bg-orange-500/15 blur-[100px]" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 -z-10 h-72 w-72 rounded-full bg-blue-500/10 blur-[100px]" />

        <div className="grid items-center gap-10 lg:grid-cols-[1.3fr_0.7fr]">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-xs font-semibold tracking-wider text-orange-400">
              <Sparkles size={14} />
              MEET THE PROJECT LEADS
            </div>

            <p className="text-sm font-semibold tracking-[3px] text-gray-400">
              PROJECT LEADERSHIP
            </p>
            <h2 className="mt-3 text-4xl font-black leading-tight text-white md:text-6xl">
              AKASH
              <span className="block text-[#ff762e]">CHAUDHARY</span>
            </h2>

            <p className="mt-5 max-w-xl text-base leading-8 text-gray-300">
              B.Tech CSE Student | Aspiring Full Stack Developer
            </p>
            <p className="mt-3 max-w-xl text-sm leading-7 text-gray-400">
              Passionate about building practical technology solutions through
              software development, data science and artificial intelligence.
              ChurnAI is an AI-based customer churn prediction and business
              intelligence project designed to turn customer data into
              meaningful insights.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-gray-300">
                <Code2 className="mr-2 inline text-orange-400" size={14} />
                Development
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-gray-300">
                <BrainCircuit className="mr-2 inline text-orange-400" size={14} />
                AI & Machine Learning
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-gray-300">
                <Sparkles className="mr-2 inline text-orange-400" size={14} />
                Innovation
              </span>
            </div>
          </div>

          <div className="mx-auto w-full max-w-sm [perspective:1000px]">
            <div className="relative rounded-3xl border border-orange-400/30 bg-gradient-to-br from-[#242a34] via-[#171c25] to-[#101318] p-7 shadow-2xl shadow-orange-950/30 transition duration-500 hover:-translate-y-2 hover:rotate-y-3">
              <div className="absolute -right-3 -top-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-400/30 bg-[#ff762e] text-white shadow-lg shadow-orange-950/40">
                <UserRound size={27} />
              </div>
              <div className="h-36 w-36 overflow-hidden rounded-full border-2 border-orange-400/60 shadow-[0_0_55px_rgba(255,118,46,0.25)]">
                <img src="/images/akash-chaudhary.png" alt="Akash Chaudhary - Developer" className="h-full w-full object-cover" />
              </div>
              <h3 className="mt-7 text-2xl font-bold text-white">
                Akash Chaudhary
              </h3>
              <p className="mt-2 text-sm text-orange-400">
                Project Lead & Developer
              </p>
              <div className="my-6 h-px bg-white/10" />
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>CHURN AI</span>
                <span className="font-semibold tracking-widest text-orange-400">
                  BUILT WITH PURPOSE
                </span>
              </div>
            </div>

            <div className="relative mt-6 rounded-3xl border border-orange-400/30 bg-gradient-to-br from-[#242a34] via-[#171c25] to-[#101318] p-7 shadow-2xl shadow-orange-950/30 transition duration-500 hover:-translate-y-2">
              <div className="absolute -right-3 -top-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-400/30 bg-[#ff762e] text-white shadow-lg shadow-orange-950/40">
                <UserRound size={27} />
              </div>
              <div className="h-36 w-36 overflow-hidden rounded-full border-2 border-orange-400/60 shadow-[0_0_55px_rgba(255,118,46,0.25)]">
                <img src="/images/shubhi-singh.png" alt="Shubhi Singh - Project Lead" className="h-full w-full object-cover" />
              </div>
              <h3 className="mt-7 text-2xl font-bold text-white">
                Shubhi Singh
              </h3>
              <p className="mt-2 text-sm text-orange-400">
                Project Lead
              </p>
              <div className="my-6 h-px bg-white/10" />
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>CHURN AI</span>
                <span className="font-semibold tracking-widest text-orange-400">
                  PROJECT LEAD
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-[#12161c] p-6 transition hover:border-orange-500/30">
          <div className="mb-5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white p-2">
            <img src="/images/srmu-logo.jpg" alt="Shri Ramswaroop Memorial University logo" className="h-full w-full object-contain" />
          </div>
          <p className="text-xs font-bold tracking-[2px] text-orange-400">
            UNIVERSITY
          </p>
          <h3 className="mt-3 text-xl font-bold text-white">
            Shri Ramswaroop Memorial University
          </h3>
          <p className="mt-2 text-sm text-gray-400">
            B.Tech – Computer Science & Engineering
          </p>
          <p className="mt-1 text-sm text-gray-500">
            Lucknow, Uttar Pradesh, India
          </p>
          <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs leading-6 text-gray-400">
              Academic institution associated with the project creator's
              engineering education.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#12161c] p-6 transition hover:border-orange-500/30">
          <div className="mb-5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white p-2">
            <img src="/images/lnt-edutech-logo.svg" alt="L&T EduTech logo" className="h-full w-full object-contain" />
          </div>
          <p className="text-xs font-bold tracking-[2px] text-orange-400">
            INDUSTRY–ACADEMIA CONTEXT
          </p>
          <h3 className="mt-3 text-2xl font-black text-white">
            L&T <span className="text-orange-400">EduTech</span>
          </h3>
          <p className="mt-2 text-sm text-gray-400">
            Learning and industry-oriented academic context
          </p>
          <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs leading-6 text-gray-400">
              The project is presented in an industry-oriented learning
              context. This section does not imply project sponsorship or a
              formal commercial partnership.
            </p>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400">
            <Users size={23} />
          </div>
          <div>
            <p className="text-xs font-bold tracking-[2px] text-orange-400">
              THE PEOPLE BEHIND THE PROJECT
            </p>
            <h3 className="text-2xl font-bold text-white">Our Team</h3>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {team.map((member, index) => (
            <div
              key={member.name}
              className={`group rounded-2xl border p-5 transition duration-300 hover:-translate-y-1 ${
                member.lead
                  ? "border-orange-500/40 bg-gradient-to-br from-orange-500/10 to-[#12161c]"
                  : "border-white/10 bg-[#12161c] hover:border-orange-500/30"
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-orange-500/20 bg-orange-500/10 text-lg font-bold text-orange-400">
                  {member.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-white">{member.name}</p>
                  <p className="mt-1 text-xs leading-5 text-gray-400">
                    {member.role}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                <span className="text-[10px] tracking-widest text-gray-500">
                  TEAM MEMBER {String(index + 1).padStart(2, "0")}
                </span>
                {member.lead && (
                  <span className="rounded-full bg-orange-500/15 px-3 py-1 text-[10px] font-semibold text-orange-400">
                    PROJECT LEAD
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-5">
          <p className="text-xs font-bold tracking-[2px] text-orange-400">
            LET'S CONNECT
          </p>
          <h3 className="mt-2 text-2xl font-bold text-white">
            Connect With Me
          </h3>
          <p className="mt-2 text-sm text-gray-400">
            Find my work, connect professionally or get in touch.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {socialLinks.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.label}
                href={item.href}
                target={item.label === "Email" ? undefined : "_blank"}
                rel={item.label === "Email" ? undefined : "noopener noreferrer"}
                className="group flex items-center gap-4 rounded-2xl border border-white/10 bg-[#12161c] p-5 transition hover:-translate-y-1 hover:border-orange-500/40 hover:bg-orange-500/[0.05]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-400 transition group-hover:bg-orange-500 group-hover:text-white">
                  <Icon size={21} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-white">{item.label}</p>
                  <p className="mt-1 text-xs text-gray-500">{item.detail}</p>
                </div>
                <ExternalLink
                  size={15}
                  className="shrink-0 text-gray-600 transition group-hover:text-orange-400"
                />
              </a>
            );
          })}
        </div>
      </section>

      <div className="rounded-2xl border border-orange-500/20 bg-gradient-to-r from-orange-500/10 via-[#151a22] to-[#151a22] p-6 text-center">
        <p className="text-sm font-semibold text-white">
          Built with curiosity, learning and a passion for technology.
        </p>
        <p className="mt-2 text-xs text-gray-500">
          ChurnAI · AI-Based Customer Churn Prediction & Business Intelligence
        </p>
      </div>
    </div>
  );
}



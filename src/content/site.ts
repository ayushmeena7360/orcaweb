/**
 * Business facts — all copied from https://orcawebdigital.com (crawl of 2026-12-05,
 * see content-source/site-content.md). Do not add facts that aren't on the live site.
 */
export const site = {
  name: "ORCAWEB DIGITAL",
  shortName: "Orcaweb Digital",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://orcawebdigital.com",
  tagline: "DOMINATE THE DIGITAL OCEAN",
  subTagline: "We don’t follow waves – we create them.",
  // Home meta description (verbatim)
  description: "A performance-focused digital marketing agency building the right online marketing mix for your business",
  footerBlurb: "End-to-end digital solutions powered by strategy, creativity, and performance.",
  // 2026-12-05: owner asked to replace orcaweb01@gmail.com with orcawebdigital@gmail.com
  emails: ["hello@orcawebdigital.com", "orcawebdigital@gmail.com"],
  phones: ["+91 73544 77544"],
  phoneHref: "tel:+917354477544",
  whatsapp: "https://wa.me/917354477544",
  // Copy mentions Indore; the live contact page only shows template placeholder addresses,
  // so no street address is published here until the client confirms it.
  locality: "Indore",
  region: "Madhya Pradesh",
  country: "IN",
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/orcaweb_digital/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/orcawebdigital/" },
    { label: "Facebook", href: "https://www.facebook.com/share/1GeRFU38v1/" },
    { label: "X (Twitter)", href: "https://x.com/ORCAWEBDIGITAL" },
  ],
} as const;

export const nav = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about/" },
  { label: "Services", href: "/services/" },
  { label: "Blog", href: "/blog/" },
  { label: "Contact", href: "/contact-us/" },
] as const;

/** Main menu; "Clients" is added after Services while the Our Clients page is switched on in /admin. */
export const navItems = (showClients: boolean): { label: string; href: string }[] =>
  showClients ? [...nav.slice(0, 3), { label: "Clients", href: "/our-clients/" }, ...nav.slice(3)] : [...nav];

export const founder = {
  name: "Sarthak Soni",
  role: "Founder & CEO – ORCAWEB DIGITAL",
  photo: "/brand/founder-owd.png",
  bio: "Sarthak Soni is the Founder & CEO of ORCAWEB DIGITAL and a seasoned digital marketing expert specializing in strategy-led, performance-driven growth. With a strong focus on data, creativity, and innovation, he helps brands build powerful digital identities and achieve measurable, scalable success. Guided by a results-first mindset, he leads ORCAWEB DIGITAL with a vision to help brands grow smarter and dominate the digital landscape.",
  links: [
    // live site's href ends in an encoded space ("%20"); trimmed here
    { label: "Instagram", href: "https://www.instagram.com/sarthaksoni_09/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/sarthaksoni01/" },
  ],
};

export const home = {
  heroSub: "We build powerful digital experiences through strategy, creativity and performance.",
  heroLine: "A performance-focused digital marketing agency building the right online marketing mix for your business",
  whoWeAre: {
    eyebrow: "Who We Are",
    heading: "Your Digital Partner for Strategic Growth helping brands expand.",
    lead: "Looking for a digital partner who truly understands your brand and growth goals? Or feel your brand is ready for the next level but needs the right digital push to get there? At ORCAWEB DIGITAL, we help brands grow, engage, and lead through powerful digital strategies, creative storytelling, and performance-driven solutions across India and global markets.",
    body: [
      "ORCAWEB DIGITAL is a full-service digital marketing company built to transform how brands connect, grow, and inspire. We don’t just help businesses exist online, we help them lead.",
      "With a blend of strategy, creativity, and data-driven execution, we create digital experiences that turn attention into trust and visibility into long-term success.",
    ],
  },
  builtToLead: {
    heading: "Built for Brands That Want to Lead",
    body: "ORCAWEB DIGITAL partners with ambitious brands across industries and global markets, delivering strategy-led, creative, and performance-driven digital solutions. Whether you’re launching something new or scaling something established, we help your brand rise above the noise, build lasting authority, and dominate its digital ecosystem.",
  },
  servicesIntro: "We offer end-to-end digital solutions designed to help brands grow, scale, and lead across platforms.",
  why: {
    heading: "Because digital dominance isn’t achieved by chance it’s built with strategy, creativity, and performance.",
    points: [
      "Strategy-first approach",
      "Creative storytelling that converts",
      "Data-backed decisions",
      "Authentic brand building",
      "India & International market experience",
      "Long-term growth focus",
    ],
  },
  processHeading: "Our proven process turns ideas into performance and strategy into measurable growth.",
  valuesIntro: "We believe strong brands are built with clarity, consistency, and purpose not shortcuts.",
  blogHeading: "Latest updates and insights to dominate the digital space",
  cta: { heading: "Ready to Dominate the Digital Ocean?", body: "Let’s build a brand that people trust, remember, and choose." },
};

/** Home-page wording of the process (About uses the longer wording below). */
export const processHome = [
  { title: "Discover & Understand", body: "We dive deep into your brand, goals, and audience." },
  { title: "Strategy & Planning", body: "We craft a clear, data-driven roadmap for growth." },
  { title: "Execute & Optimize", body: "We launch, monitor, and continuously improve performance." },
  { title: "Scale & Dominate", body: "We scale what works and build long-term digital dominance." },
];

export const processAbout = [
  { title: "Discover & Understand", body: "We analyze your brand, audience, and market to uncover real growth opportunities." },
  { title: "Strategy & Planning", body: "We design data-driven strategies aligned with your business goals." },
  { title: "Execute & Optimize", body: "We implement, test, and continuously optimize campaigns for maximum performance." },
  { title: "Scale & Dominate", body: "We scale what works to help your brand grow faster and lead its digital space." },
];

/** Descriptions are the real copy from /about/ (the home page only had placeholder text). */
export const values = [
  { title: "Authenticity over algorithms", body: "We focus on building real, meaningful connections with audiences, not relying on shortcuts or temporary tactics." },
  { title: "Creativity over trends", body: "We believe in original ideas that help brands stand out, instead of following short-lived trends." },
  { title: "Value over vanity metrics", body: "We prioritize real growth, leads, sales, and impact over surface-level numbers." },
  { title: "Consistency & innovation", body: "We combine consistent execution with forward-thinking strategies to deliver long-term performance." },
  { title: "Performance-driven mindset", body: "Every action we take is guided by data, results, and measurable business outcomes." },
];

/** Certification logos as shown on the live home page (no certificate titles are published). */
export const certifications = [
  { name: "Google Skillshop", src: "/certs/Google-skillshop.png" },
  { name: "Coursera", src: "/certs/coursera.png" },
  { name: "Google Digital Garage", src: "/certs/google-digital-garage.png" },
  { name: "HubSpot", src: "/certs/hubspot.png" },
  { name: "Semrush", src: "/certs/semrush.png" },
];

export const about = {
  metaDescription:
    "Sarthak Soni is the Founder & CEO of ORCAWEB DIGITAL and a seasoned digital marketing expert specializing in strategy-led, performance-driven growth.",
  whoWeAre: {
    heading: "At ORCAWEB DIGITAL, we believe great brands aren’t created overnight, they’re built through strategy, creativity, and consistency.",
    body: "We are a full-service, results-driven digital marketing agency helping businesses across India and international markets build a powerful and lasting digital presence. From startups to scaling brands, we partner with businesses that seek more than just visibility; they aim for growth, impact, and digital dominance.",
  },
  philosophy:
    "We combine innovation with design, data with insight, and strategy with storytelling to deliver digital experiences that inspire action and build long-term relationships.",
  team: {
    heading: "A Team Built to Dominate",
    intro: "A unified team of specialists combining strategy, creativity, and performance to deliver real digital impact.",
    roles: [
      { title: "Content Writers", body: "Our writers craft strategic, SEO-focused content that tells your brand story, builds authority, and drives real engagement across digital platforms." },
      { title: "Creative Designers", body: "Our designers create visually powerful and brand-aligned designs that capture attention, communicate clearly, and elevate brand identity." },
      { title: "Performance Marketers", body: "Our performance marketers plan and execute data-driven campaigns focused on leads, sales, and measurable ROI, ensuring every rupee delivers value." },
      { title: "Social Media Managers", body: "Our social media managers build strong online communities through consistent content, engagement strategies, and platform-specific growth planning." },
      { title: "Web Developers", body: "Our developers build fast, secure, and scalable websites designed to deliver seamless user experiences and high conversion performance" },
      { title: "Video Editors", body: "Our video editors produce high-quality videos optimized for social media, ads, OTT platforms, and brand storytelling to maximize engagement." },
      { title: "Account Managers", body: "Our account managers ensure smooth communication, clear strategy alignment, and long-term partnerships by keeping projects on track and clients informed" },
      { title: "Digital Experts", body: "Our digital experts bring strategic insight, industry knowledge, and innovation together to guide brands toward sustainable digital growth." },
    ],
    support: "24 Hours Support",
  },
  orca: {
    heading: "The Meaning Behind ORCA",
    sub: "Inspired by the Orca, where intelligence and power define true dominance.",
    body: [
      "Inspired by the Orca, one of the most intelligent, powerful, and socially connected apex predators of the ocean, ORCAWEB DIGITAL represents strength driven by strategy, precision, and control. The Orca rules the ocean not through chaos, but through intelligence, coordination, and dominance, making it a true symbol of leadership at the top.",
      "Just as the Orca dominates the ocean as an apex predator, we help brands navigate and dominate the digital world with smart strategies, creative execution, and performance-driven marketing. Bold, calculated, and results-focused, ORCAWEB DIGITAL exists to help brands rise above the noise and dominate the digital ocean.",
    ],
    link: "/why-were-called-orcaweb-digital-the-meaning-behind-our-name/",
  },
  tagline: {
    body: [
      "At ORCAWEB DIGITAL, Dominate the Digital Ocean is more than just a tagline, it’s our mindset and our promise. In a digital world that’s constantly evolving like an ocean, brands need more than visibility; they need direction, strength, and leadership.",
      "This tagline represents our belief in helping brands rise above the noise, navigate the digital space with confidence, and establish true dominance through strategy, performance, and clarity. We don’t chase trends or temporary growth – we create powerful digital waves that position brands as leaders in their market.",
      "Guided by purpose, data-driven strategy, and performance-focused execution, we empower businesses to not just survive online, but to lead, scale, and dominate their digital space.",
    ],
  },
  mission: "To empower brands with digital strategies that create trust, growth, and lasting impact.",
  vision: "To become a globally trusted digital marketing partner known for creativity, innovation, and results.",
  cta: "Let’s Surf the Digital Wave Together",
};

export const contact = {
  heading: "Let’s Surf the Digital Wave Together",
  formIntro: "Fill out this form to connect directly with our digital marketing experts",
  metaDescription: "Your digital journey starts here. Let’s collaborate and take your brand to the next level",
  direct: {
    eyebrow: "Reach Us Directly",
    heading: "Let’s Build Something Powerful",
    body: "Ready to grow your brand and dominate the digital ocean? Whether you’re just starting or scaling, ORCAWEB DIGITAL partners with you to deliver strategy-driven digital solutions that drive real growth. Let’s build powerful digital experiences together.",
  },
  discuss: {
    eyebrow: "Let's discuss",
    heading: "Schedule a call",
    sub: "Every powerful digital presence begins with the right conversation.",
    body: "Share your goals with us, and our team will connect with you to understand your vision and recommend a strategy built for growth, performance, and long-term impact.",
  },
};

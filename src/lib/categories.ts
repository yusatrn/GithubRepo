export interface CategoryDefinition {
  slug: string;
  nameTr: string;
  nameEn: string;
  descriptionTr: string;
  icon: string;
  subcategories: string[];
  githubTopics: string[];
  keywords: string[];
}

export const CATEGORIES: CategoryDefinition[] = [
  {
    slug: "artificial-intelligence",
    nameTr: "Yapay Zeka",
    nameEn: "Artificial Intelligence",
    descriptionTr: "LLM uygulamaları, yapay zeka ajanları, RAG sistemleri ve üretken yapay zeka araçları.",
    icon: "BrainCircuit",
    subcategories: ["LLM & Sohbet", "Yapay Zeka Ajanları", "RAG & Vektör Arama", "Ses & Görüntü Üretimi"],
    githubTopics: ["ai", "llm", "ai-agent", "generative-ai", "rag", "openai", "langchain"],
    keywords: ["ai", "llm", "agent", "gpt", "ollama", "rag", "mcp", "prompt", "generative", "copilot"],
  },
  {
    slug: "machine-learning",
    nameTr: "Makine Öğrenimi",
    nameEn: "Machine Learning",
    descriptionTr: "Derin öğrenme kütüphaneleri, model eğitimi, bilgisayarlı görü ve NLP çerçeveleri.",
    icon: "Cpu",
    subcategories: ["Derin Öğrenme", "Bilgisayarlı Görü", "Doğal Dil İşleme", "Model Eğitimi & Fine-Tuning"],
    githubTopics: ["machine-learning", "deep-learning", "pytorch", "tensorflow", "computer-vision", "nlp"],
    keywords: ["machine learning", "deep learning", "neural", "pytorch", "tensorflow", "transformer", "inference", "training"],
  },
  {
    slug: "web-development",
    nameTr: "Web Geliştirme",
    nameEn: "Web Development",
    descriptionTr: "Modern frontend çerçeveleri, full-stack web uygulamaları, SSR motorları ve CMS sistemleri.",
    icon: "Globe",
    subcategories: ["Frontend Çerçeveleri", "Full-Stack Şablonlar", "CMS & Blog", "E-Ticaret"],
    githubTopics: ["web", "nextjs", "react", "vue", "svelte", "fullstack", "web-development"],
    keywords: ["react", "nextjs", "next.js", "vue", "svelte", "astro", "frontend", "fullstack", "webapp", "cms"],
  },
  {
    slug: "mobile-development",
    nameTr: "Mobil Geliştirme",
    nameEn: "Mobile Development",
    descriptionTr: "iOS, Android, React Native ve Flutter tabanlı mobil uygulama projeleri ve SDK'lar.",
    icon: "Smartphone",
    subcategories: ["React Native", "Flutter", "iOS / Swift", "Android / Kotlin"],
    githubTopics: ["mobile", "react-native", "flutter", "ios", "android", "swift", "kotlin"],
    keywords: ["mobile", "ios", "android", "flutter", "react-native", "expo", "swiftui", "kotlin"],
  },
  {
    slug: "cybersecurity",
    nameTr: "Siber Güvenlik",
    nameEn: "Cybersecurity",
    descriptionTr: "Sızma testi araçları, güvenlik tarayıcıları, kimlik doğrulama ve kriptografi projeleri.",
    icon: "ShieldCheck",
    subcategories: ["Güvenlik Tarama", "Kimlik & Erişim", "Ağ Güvenliği", "Gizlilik & Şifreleme"],
    githubTopics: ["security", "cybersecurity", "pentesting", "infosec", "cryptography", "auth"],
    keywords: ["security", "pentest", "vulnerability", "scanner", "firewall", "encryption", "oauth", "zero-trust"],
  },
  {
    slug: "automation",
    nameTr: "Otomasyon",
    nameEn: "Automation",
    descriptionTr: "İş akışı otomasyonu, tarayıcı botları, veri kazıma ve süreç orkestrasyon araçları.",
    icon: "Workflow",
    subcategories: ["İş Akışı Otomasyonu", "Tarayıcı & Scraping", "RPA & Botlar", "Zamanlanmış Görevler"],
    githubTopics: ["automation", "workflow", "scraping", "rpa", "bot", "n8n", "playwright"],
    keywords: ["automation", "workflow", "scrape", "crawler", "playwright", "puppeteer", "scheduler", "pipeline"],
  },
  {
    slug: "developer-tools",
    nameTr: "Geliştirici Araçları",
    nameEn: "Developer Tools",
    descriptionTr: "CLI araçları, kod editör eklentileri, hata ayıklama, test ve derleme sistemleri.",
    icon: "Terminal",
    subcategories: ["CLI Araçları", "IDE & Editörler", "Test & Hata Ayıklama", "Kod Kalitesi & Linting"],
    githubTopics: ["cli", "developer-tools", "devtools", "terminal", "ide", "testing"],
    keywords: ["cli", "terminal", "linter", "formatter", "debugger", "compiler", "bundler", "sdk", "devtools"],
  },
  {
    slug: "saas-projects",
    nameTr: "SaaS Projeleri",
    nameEn: "SaaS Projects",
    descriptionTr: "Kendi sunucunuzda barındırabileceğiniz açık kaynak SaaS ürünleri ve girişim başlangıç kitleri.",
    icon: "Rocket",
    subcategories: ["Self-Hosted SaaS", "SaaS Başlangıç Kitleri", "Analitik & İzleme", "Müşteri Yönetimi"],
    githubTopics: ["saas", "self-hosted", "open-source-alternative", "boilerplate", "startup"],
    keywords: ["saas", "self-hosted", "alternative", "multi-tenant", "billing", "stripe", "subscription"],
  },
  {
    slug: "apis",
    nameTr: "API'ler ve Backend",
    nameEn: "APIs",
    descriptionTr: "REST, GraphQL, gRPC çerçeveleri, API ağ geçitleri ve açık kaynak backend servisleri.",
    icon: "Webhook",
    subcategories: ["Backend Çerçeveleri", "API Gateway", "GraphQL & tRPC", "Veritabanı Araçları"],
    githubTopics: ["api", "rest-api", "graphql", "backend", "microservices", "baas"],
    keywords: ["api", "graphql", "rest", "grpc", "backend", "gateway", "webhook", "serverless", "supabase"],
  },
  {
    slug: "data-science",
    nameTr: "Veri Bilimi",
    nameEn: "Data Science",
    descriptionTr: "Veri analizi, görselleştirme, ETL boru hatları ve büyük veri işleme platformları.",
    icon: "BarChart3",
    subcategories: ["Veri Görselleştirme", "ETL & Veri Mühendisliği", "İstatistik & Analitik", "BI Panelleri"],
    githubTopics: ["data-science", "analytics", "data-visualization", "etl", "big-data", "pandas"],
    keywords: ["data", "analytics", "dashboard", "visualization", "etl", "warehouse", "duckdb", "pandas", "bi"],
  },
  {
    slug: "game-development",
    nameTr: "Oyun Geliştirme",
    nameEn: "Game Development",
    descriptionTr: "Açık kaynak oyun motorları, 3D/WebGL kütüphaneleri, fizik motorları ve oyun araçları.",
    icon: "Gamepad2",
    subcategories: ["Oyun Motorları", "WebGL & 3D", "2D Oyun Araçları", "Fizik & Gölgelendiriciler"],
    githubTopics: ["gamedev", "game-engine", "webgl", "threejs", "godot", "unity"],
    keywords: ["game", "engine", "webgl", "threejs", "godot", "shader", "physics", "ecs", "2d", "3d"],
  },
  {
    slug: "blockchain",
    nameTr: "Blokzincir ve Web3",
    nameEn: "Blockchain",
    descriptionTr: "Akıllı sözleşme çerçeveleri, cüzdan altyapıları, DeFi protokolleri ve Web3 geliştirme kitleri.",
    icon: "Blocks",
    subcategories: ["Akıllı Sözleşmeler", "Web3 SDK", "Cüzdan & Kimlik", "Düğüm & Altyapı"],
    githubTopics: ["blockchain", "web3", "ethereum", "solidity", "solana", "crypto"],
    keywords: ["blockchain", "web3", "ethereum", "solidity", "solana", "smart contract", "defi", "wallet"],
  },
  {
    slug: "devops",
    nameTr: "DevOps ve Bulut",
    nameEn: "DevOps",
    descriptionTr: "Docker, Kubernetes, CI/CD, gözlemlenebilirlik ve altyapı otomasyonu projeleri.",
    icon: "Container",
    subcategories: ["Konteyner & Kubernetes", "CI/CD", "İzleme & Gözlemlenebilirlik", "Altyapı (IaC)"],
    githubTopics: ["devops", "docker", "kubernetes", "cicd", "terraform", "monitoring", "cloud"],
    keywords: ["docker", "kubernetes", "k8s", "devops", "deploy", "ci/cd", "terraform", "prometheus", "observability"],
  },
  {
    slug: "ui-ux",
    nameTr: "UI / UX ve Tasarım",
    nameEn: "UI/UX",
    descriptionTr: "Bileşen kütüphaneleri, tasarım sistemleri, ikon paketleri ve animasyon motorları.",
    icon: "Palette",
    subcategories: ["Bileşen Kütüphaneleri", "Tasarım Sistemleri", "Animasyon", "İkon & Tipografi"],
    githubTopics: ["ui", "design-system", "tailwindcss", "components", "animation", "ux"],
    keywords: ["ui", "component", "design system", "tailwind", "shadcn", "radix", "animation", "icons", "css"],
  },
  {
    slug: "open-source-utilities",
    nameTr: "Açık Kaynak Araçlar",
    nameEn: "Open Source Utilities",
    descriptionTr: "Günlük geliştirme ve sistem kullanımını kolaylaştıran pratik açık kaynak yardımcı programlar.",
    icon: "Wrench",
    subcategories: ["Dosya & Medya", "Ağ Araçları", "Sistem Yardımcıları", "Dönüştürücüler"],
    githubTopics: ["utility", "utilities", "tools", "open-source", "selfhosted"],
    keywords: ["utility", "converter", "ffmpeg", "pdf", "markdown", "downloader", "sync", "backup"],
  },
  {
    slug: "education",
    nameTr: "Eğitim ve Öğrenme",
    nameEn: "Education",
    descriptionTr: "Yol haritaları, interaktif kurslar, algoritma rehberleri ve açık kaynak eğitim platformları.",
    icon: "GraduationCap",
    subcategories: ["Geliştirici Yol Haritaları", "Algoritmalar & Mülakat", "İnteraktif Eğitim", "LMS Platformları"],
    githubTopics: ["education", "learning", "roadmap", "tutorial", "awesome", "courses"],
    keywords: ["learn", "tutorial", "roadmap", "course", "book", "interview", "algorithms", "education", "guide"],
  },
  {
    slug: "productivity",
    nameTr: "Üretkenlik",
    nameEn: "Productivity",
    descriptionTr: "Not alma uygulamaları, görev yöneticileri, bilgi tabanları ve takvim çözümleri.",
    icon: "CheckSquare",
    subcategories: ["Not Alma & Wiki", "Görev & Proje Yönetimi", "Takvim & Planlama", "Kişisel Bilgi Yönetimi"],
    githubTopics: ["productivity", "notes", "knowledge-base", "task-manager", "calendar", "notion-alternative"],
    keywords: ["notes", "wiki", "kanban", "todo", "calendar", "productivity", "knowledge", "bookmark"],
  },
  {
    slug: "business-tools",
    nameTr: "İş Araçları",
    nameEn: "Business Tools",
    descriptionTr: "CRM, ERP, faturalandırma, destek masası ve kurumsal ekip iş birliği yazılımları.",
    icon: "Briefcase",
    subcategories: ["CRM & Satış", "ERP & Finans", "Müşteri Desteği", "Ekip İletişimi"],
    githubTopics: ["crm", "erp", "business", "invoicing", "helpdesk", "collaboration"],
    keywords: ["crm", "erp", "invoice", "accounting", "helpdesk", "support", "hr", "ecommerce", "enterprise"],
  },
];

export function getCategoryBySlug(slug: string): CategoryDefinition | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function classifyRepositoryLocally(input: {
  name: string;
  description?: string | null;
  topics?: string[];
  language?: string | null;
  readmeExcerpt?: string | null;
}): { categorySlug: string; subCategory: string; secondaryTags: string[] } {
  const haystack = [
    input.name,
    input.description ?? "",
    ...(input.topics ?? []),
    input.language ?? "",
    (input.readmeExcerpt ?? "").slice(0, 1500),
  ]
    .join(" ")
    .toLowerCase();

  let bestSlug = "developer-tools";
  let bestScore = -1;
  const matchedCategories: { slug: string; score: number }[] = [];

  for (const cat of CATEGORIES) {
    let score = 0;
    for (const topic of cat.githubTopics) {
      if ((input.topics ?? []).some((t) => t.toLowerCase() === topic)) {
        score += 5;
      } else if (haystack.includes(topic)) {
        score += 2;
      }
    }
    for (const kw of cat.keywords) {
      if (haystack.includes(kw)) {
        score += 1.5;
      }
    }
    if (score > 0) {
      matchedCategories.push({ slug: cat.slug, score });
    }
    if (score > bestScore) {
      bestScore = score;
      bestSlug = cat.slug;
    }
  }

  const chosen = getCategoryBySlug(bestSlug) ?? CATEGORIES[6];
  // Pick a fitting subcategory based on keyword overlap or default to first
  let subCategory = chosen.subcategories[0];
  for (const sub of chosen.subcategories) {
    const words = sub.toLowerCase().split(/[\s&/]+/).filter((w) => w.length > 2);
    if (words.some((w) => haystack.includes(w))) {
      subCategory = sub;
      break;
    }
  }

  const secondaryTags = matchedCategories
    .sort((a, b) => b.score - a.score)
    .slice(1, 4)
    .map((m) => getCategoryBySlug(m.slug)?.nameTr)
    .filter((v): v is string => Boolean(v));

  return {
    categorySlug: chosen.slug,
    subCategory,
    secondaryTags,
  };
}

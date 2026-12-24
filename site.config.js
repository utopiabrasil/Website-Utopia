// Endereço, título e descrição de cada página. O build, o sitemap e o @head saem daqui.
// Opcionais por página: ogTitle e ogDescription (texto só da prévia do link);
// scriptAntesDePintar (o script muda a altura da página: a primeira pintura espera por ele).
export const site = {
  url: 'https://utopiasolutions.com.br',
  name: 'Utopia',
  ogImage: '/og-utopia.png',
};

export const pages = {
  '/index.html': {
    path: '/',
    scriptAntesDePintar: true,
    title: 'Utopia Solutions | Criamos soluções para o seu negócio',
    description: 'Software house com produtos próprios e soluções sob medida: agentes de IA, automação, integração, landing pages, base de conhecimento, SaaS e BI.',
    ogTitle: 'Utopia: criamos soluções para o seu negócio',
    ogDescription: 'Uma software house com produtos próprios, Butequim e Colibri, e soluções sob medida para a sua empresa.',
  },
  '/pages/agentes-ia.html': {
    path: '/pages/agentes-ia.html',
    title: 'Agente IA SDR no WhatsApp | Utopia Solutions',
    description: 'O clone do seu melhor vendedor operando 24/7. Atende, qualifica e agenda no WhatsApp sem furar o funil. Diagnóstico gratuito.',
  },
  '/pages/automacao.html': {
    path: '/pages/automacao.html',
    title: 'Automação de Processos | Utopia Solutions',
    description: 'Automação de processos operacionais, cobrança e onboarding. Elimine tarefas repetitivas e escale sua operação.',
  },
  '/pages/base-conhecimento.html': {
    path: '/pages/base-conhecimento.html',
    title: 'Base de Conhecimento IA (RAG) | Utopia Solutions',
    description: 'Transforme seus PDFs, treinamentos e manuais em um Chatbot inteligente. Seu time responde perguntas complexas em 1 segundo.',
  },
  '/pages/integracao.html': {
    path: '/pages/integracao.html',
    title: 'Integração de Sistemas | Utopia Solutions',
    description: 'Conectamos seu CRM, ERP, marketing e pagamentos em uma única arquitetura fluida e sem perda de dados.',
  },
  '/pages/landing-pages.html': {
    path: '/pages/landing-pages.html',
    title: 'Landing Pages High-End | Utopia Solutions',
    description: 'Design focado em conversão, carregamento ultra-rápido e neurodesign. Pare de perder leads com páginas genéricas.',
  },
  '/pages/saas.html': {
    path: '/pages/saas.html',
    title: 'Desenvolvimento SaaS | Utopia Solutions',
    description: 'Transforme sua operação interna em um software de alto nível. UX premium, arquitetura escalável e segurança de dados.',
  },
};

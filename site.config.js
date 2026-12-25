// Endereço, título e descrição de cada página. O build, o sitemap e o @head saem daqui.
// `mensagem` é o texto que já vai escrito no WhatsApp (href="@zap" no HTML).
// `mensagens` são as de um link só: href="@zap:heyveia" usa `mensagens.heyveia`.
// Opcionais: ogTitle e ogDescription (texto só da prévia do link); foraDaBusca (noindex, sem canonical nem sitemap);
// scriptAntesDePintar (o script muda a altura da página: a primeira pintura espera por ele).
export const site = {
  url: 'https://utopiasolutions.com.br',
  name: 'Utopia',
  ogImage: '/og-utopia.png',
  whatsapp: '5527992630725',
};

export const pages = {
  '/index.html': {
    path: '/',
    scriptAntesDePintar: true,
    title: 'Utopia Solutions | Criamos soluções para o seu negócio',
    description: 'Software house com produtos próprios e soluções sob medida: agentes de IA, automação, integração, landing pages, base de conhecimento, SaaS e BI.',
    ogTitle: 'Utopia: criamos soluções para o seu negócio',
    ogDescription: 'Uma software house com produtos próprios, Butequim, Colibri e HeyVeia, e soluções sob medida para a sua empresa.',
    mensagem: 'Olá! Quero falar sobre um projeto para o meu negócio.',
    mensagens: { heyveia: 'Olá! Vi a HeyVeia no site da Utopia e quero saber mais.' },
  },
  '/pages/agentes-ia.html': {
    path: '/pages/agentes-ia.html',
    title: 'Agentes de IA no WhatsApp | Utopia Solutions',
    description: 'Um atendente automático responde o cliente no WhatsApp, faz as primeiras perguntas, marca horário e passa para a equipe quando precisa.',
    mensagem: 'Olá! Quero saber sobre um agente de IA para o meu WhatsApp.',
  },
  '/pages/automacao.html': {
    path: '/pages/automacao.html',
    title: 'Automação de processos | Utopia Solutions',
    description: 'Cobrança, boas-vindas e relatórios disparam sozinhos, pela regra que você definir. Conte a sua tarefa repetida no WhatsApp.',
    mensagem: 'Olá! Quero automatizar uma tarefa do meu negócio.',
  },
  '/pages/base-conhecimento.html': {
    path: '/pages/base-conhecimento.html',
    title: 'Base de conhecimento com IA | Utopia Solutions',
    description: 'Sua equipe pergunta, a IA responde com base nos seus documentos e mostra a fonte. Conte no WhatsApp onde eles estão.',
    mensagem: 'Olá! Quero uma base de conhecimento para a minha equipe.',
  },
  '/pages/integracao.html': {
    path: '/pages/integracao.html',
    title: 'Integração de sistemas | Utopia Solutions',
    description: 'Venda, pagamento e cadastro passam de um sistema para outro sem ninguém copiar. Diga quais programas usa e conferimos se podem conversar.',
    mensagem: 'Olá! Quero integrar os sistemas que uso.',
  },
  '/pages/landing-pages.html': {
    path: '/pages/landing-pages.html',
    title: 'Landing pages para anúncios | Utopia Solutions',
    description: 'Uma página para quem clicou no seu anúncio entender a oferta e chamar você. Texto, desenho para celular e medição de cliques.',
    mensagem: 'Olá! Quero uma landing page para o meu anúncio.',
  },
  '/pages/saas.html': {
    path: '/pages/saas.html',
    title: 'Sistemas sob medida, SaaS e BI | Utopia Solutions',
    description: 'Sistemas que rodam no navegador e painéis que mostram os números do negócio, criados sob medida. Fale com a Utopia no WhatsApp.',
    mensagem: 'Olá! Quero um sistema sob medida para o meu negócio.',
  },
  // A Vercel entrega este arquivo, com código 404, para todo endereço que não existe.
  '/404.html': {
    path: '/404.html',
    title: 'Página não encontrada | Utopia Solutions',
    description: 'Volte ao início ou diga o que procurava.',
    mensagem: 'Olá! Procurei uma página no site e não achei.',
    foraDaBusca: true,
  },
};

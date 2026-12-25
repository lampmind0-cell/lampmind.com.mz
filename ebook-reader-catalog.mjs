/* Fixed manifest of the five founder-published free PDFs; no arbitrary sources. */
export const books=Object.freeze([
  {
    "id": "free-1",
    "name": "Programação Ladder — Do Zero à Automação Industrial",
    "url": "/assets/ebooks/edicao-digital-845bfd811d0e/LampMind_Programacao_Ladder_Edicao_Digital.pdf",
    "cover": "./assets/ebooks/free-1.webp"
  },
  {
    "id": "free-2",
    "name": "Comandos Eléctricos — Fundamentos de Acionamento de Motores",
    "url": "/assets/ebooks/edicao-digital-1f0e3bf8283a/LampMind_Comandos_Electricos_Edicao_Digital.pdf",
    "cover": "./assets/ebooks/free-2.webp"
  },
  {
    "id": "free-3",
    "name": "Vida Universitária — Guia Completo para Aproveitar Cada Fase",
    "url": "/assets/ebooks/edicao-digital-c3d53946c9bb/LampMind_Vida_Universitaria_Edicao_Digital.pdf",
    "cover": "./assets/ebooks/free-3.webp"
  },
  {
    "id": "free-4",
    "name": "Empreendedorismo para Jovens Moçambicanos",
    "url": "/assets/ebooks/edicao-digital-f0c26ed8956d/LampMind_Empreendedorismo_Jovens_Mocambicanos_Edicao_Digital.pdf",
    "cover": "./assets/ebooks/free-4.webp"
  },
  {
    "id": "free-5",
    "name": "Pequenos Experimentos — Ciência para Fazer em Casa",
    "url": "/assets/ebooks/edicao-digital-4731981a3bc9/LampMind_Pequenos_Experimentos_Edicao_Digital.pdf",
    "cover": "./assets/ebooks/free-5.webp"
  }
].map(Object.freeze));
export const getBook=id=>books.find(book=>book.id===id)||null;
export const returnHash=(id,from)=>from==='academia'?'#academia':from==='biblioteca'?'#biblioteca':from==='guardados'?'#guardados':from==='produto'&&getBook(id)?'#produto-'+id:'#loja';

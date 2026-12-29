if(!new URLSearchParams(location.search).getAll('modo').includes('medida')){
const root=document.getElementById('template-gallery');
const c=document.createElement('article');c.className='premium-model';c.dataset.template='restaurante-premium';
const img=document.createElement('img');img.src='./assets/website-gallery/restaurante-premium.webp';img.alt='Pizza artesanal com tomate e manjericão';img.loading='lazy';
const h=document.createElement('h2');h.textContent='Restaurante · ementa interactiva';
const p=document.createElement('p');p.textContent='Produtos, tamanhos, preços, carrinho e reserva demonstrativa.';
const a=document.createElement('a');a.href='./restaurante-studio.html';a.textContent='Experimentar grátis';a.setAttribute('aria-label','Experimentar gratuitamente o modelo de restaurante premium');
c.append(img,h,p,a);root.append(c);

}

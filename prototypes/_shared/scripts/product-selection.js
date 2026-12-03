(function (host) {
  'use strict';
  const filterSKUs = (catalog, {category = '', name = '', sku = ''}) => {
    const productName = name.trim().toLowerCase(), skuCode = sku.trim().toLowerCase();
    return catalog.filter(product => !product.disabled && (!category || product.category === category)
      && product.name.toLowerCase().includes(productName) && product.id.toLowerCase().includes(skuCode));
  };
  const variants = (catalog, product) => catalog.filter(item => (item.productId || item.id) === (product.productId || product.id));
  const cover = images => images?.find(image => image.cover) || images?.[0];
  const picture = product => {
    const sku = cover(product.skuImages), main = cover(product.productImages);
    return sku ? {image:sku,source:'sku'} : main ? {image:main,source:'product'} : null;
  };
  const safe = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sourceLabel = source => source === 'sku' ? 'SKU 图片' : source === 'product' ? '商品主图' : '暂无图片';
  function thumbnail(product = {}) {
    const candidates = [{image:cover(product.skuImages),source:'sku'},{image:cover(product.productImages),source:'product'}].filter(item=>item.image);
    const source = candidates[0]?.source || 'none', label = `${product.name || '商品'} · ${sourceLabel(source)}`;
    const images = candidates.map(({image,source},index)=>{
      let src = image.src, style = '';
      if(image.tile != null) {
        src = '../assets/images/product-demo-catalog.jpg';
        const column=image.tile%3,row=Math.floor(image.tile/3),width=image.zoom?430:300,height=image.zoom?286.667:200;
        const x=image.zoom?[7,50,93][column]:column*50,y=image.zoom?[12,88][row]:row*100;
        style=`width:${width}%;height:${height}%;left:${(100-width)*x/100}%;top:${(100-height)*y/100}%;object-fit:fill;`;
      }
      return `<img data-erp-thumb data-image-source="${source}" src="${safe(src)}" alt="" aria-hidden="true" style="${style}" ${index ? 'hidden' : ''}>`;
    }).join('');
    return `<span class="erp-product-thumb" role="img" aria-label="${safe(label)}" title="${safe(label)}" data-image-name="${safe(product.name || '商品')}" data-image-source="${source}"><span class="erp-product-placeholder" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m3 7 9-4 9 4v10l-9 4-9-4zm0 0 9 4 9-4m-9 4v10M7 5l10 4"/></svg><span>暂无图片</span></span>${images}</span>`;
  }
  host.ERPProductSelection = {filterSKUs, variants, picture, thumbnail};
  if(typeof document !== 'undefined') document.addEventListener('error',event=>{
    const image=event.target;
    if(!image.matches?.('[data-erp-thumb]'))return;
    const frame=image.closest('.erp-product-thumb'),visible=!image.hidden;
    image.remove();
    if(!visible)return;
    const next=frame.querySelector('img');
    if(next)next.hidden=false;
    const source=next?.dataset.imageSource || 'none';
    frame.dataset.imageSource=source;
    frame.setAttribute('aria-label',`${frame.dataset.imageName} · ${sourceLabel(source)}`);
    frame.title=frame.getAttribute('aria-label');
  },true);
})(typeof window === 'undefined' ? module.exports : window);

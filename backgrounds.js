// Street Brasil Fighters - cenários
// Ilustrações enviadas pelo usuário, uma homenagem às 7 regiões do Brasil.

const BACKGROUNDS = [
  { id: 'brasilia', name: 'Brasília', file: 'brasilia.jpg' },
  { id: 'saopaulo', name: 'São Paulo (MASP)', file: 'saopaulo.jpg' },
  { id: 'rio', name: 'Rio de Janeiro', file: 'rio.jpg' },
  { id: 'minas', name: 'Minas Gerais', file: 'minas.jpg' },
  { id: 'amazonia', name: 'Amazônia', file: 'amazonia.jpg' },
  { id: 'sertao', name: 'Sertão Nordestino', file: 'sertao.jpg' },
  { id: 'pampas', name: 'Pampas Gaúchos', file: 'pampas.jpg' }
];

BACKGROUNDS.forEach((bg) => {
  const img = new Image();
  img.src = R('assets/backgrounds/' + bg.file);
  bg.img = img;
  bg.draw = function (ctx, w, h) {
    if (img.complete && img.naturalWidth) {
      ctx.drawImage(img, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#223';
      ctx.fillRect(0, 0, w, h);
    }
  };
});

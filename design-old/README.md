<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<title>Admin – edycja produktu</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Space+Grotesk:wght@500;700&amp;display=swap" rel="stylesheet">
<style>
body{margin:0;background:#F5F5F4}
a{color:#1C1917;text-decoration:none}a:hover{color:#C2410C}
</style>
</helmet>
<div style="width: 100%; min-height: 100vh; display: flex; flex-wrap: wrap; background: #F5F5F4; color: #1C1917; font-family: Inter, system-ui, sans-serif; font-size: 14px;">

<aside style="flex: 1 1 240px; max-width: 260px; min-width: 220px; background: #1C1917; color: #E7E5E4; padding: 24px 16px; display: flex; flex-direction: column; gap: 24px; box-sizing: border-box;">
<div style="padding: 0 10px; display: flex; flex-direction: column; gap: 2px;"><span style="font-family: 'Space Grotesk', sans-serif; font-weight: 700; font-size: 22px; color: #FFFFFF; letter-spacing: 0.04em;">SKORYK</span><span style="font-size: 12px; color: #A8A29E;">Panel administracyjny</span></div>
<nav style="display: flex; flex-direction: column; gap: 2px;">
<sc-for list="{{nav}}" as="n" hint-placeholder-count="10">
<a href="{{n.href}}" style="display: flex; align-items: center; justify-content: space-between; height: 42px; padding: 0 12px; border-radius: 8px; color: {{n.color}}; background: {{n.bg}}; font-weight: 500;">{{n.label}}<sc-if value="{{n.badge}}" hint-placeholder-val="{{false}}"><span style="background: #C2410C; color: #FFFFFF; font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: 999px;">{{n.badge}}</span></sc-if></a>
</sc-for>
</nav>
</aside>

<div style="flex: 999 1 560px; min-width: 0;">
<main style="padding: 32px; display: flex; flex-direction: column; gap: 20px; max-width: 1240px; box-sizing: border-box; width: 100%;">
<a href="AdminProducts.dc.html" style="color: #57534E;">← Produkty</a>
<div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;">
<h1 style="margin: 0; font-family: 'Space Grotesk', sans-serif; font-size: 30px;">Kubek ceramiczny 350 ml</h1>
<div style="display: flex; gap: 10px;">
<a href="Product.dc.html" style="height: 44px; padding: 0 16px; display: flex; align-items: center; border: 1px solid #D6D3D1; border-radius: 10px; background: #FFFFFF; font-weight: 500;">Podgląd ↗</a>
<button type="button" style="height: 44px; padding: 0 20px; border: 0; border-radius: 10px; background: #C2410C; color: #FFFFFF; font: inherit; font-weight: 600;">Zapisz</button>
</div>
</div>

<div style="display: flex; flex-wrap: wrap; gap: 20px; align-items: flex-start;">
<div style="flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 20px;">

<section style="background: #FFFFFF; border: 1px solid #E7E5E4; border-radius: 14px; padding: 24px; display: flex; flex-direction: column; gap: 16px;">
<h2 style="margin: 0; font-size: 17px;">Podstawowe informacje</h2>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Nazwa produktu<input value="Kubek ceramiczny 350 ml" style="height: 44px; padding: 0 12px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit; font-weight: 400;"></label>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px;">
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Slug<input value="kubek-ceramiczny-350-ml" style="height: 44px; padding: 0 12px; border: 1px solid #D6D3D1; border-radius: 10px; font-family: ui-monospace, monospace; font-size: 13px;"></label>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">SKU<input value="KUB-350" style="height: 44px; padding: 0 12px; border: 1px solid #D6D3D1; border-radius: 10px; font-family: ui-monospace, monospace; font-size: 13px;"></label>
</div>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Opis
<div style="border: 1px solid #D6D3D1; border-radius: 10px; overflow: hidden;">
<div style="display: flex; gap: 4px; padding: 6px; background: #FAFAF9; border-bottom: 1px solid #E7E5E4; font-weight: 400;"><span style="padding: 4px 10px; font-weight: 700;">B</span><span style="padding: 4px 10px; font-style: italic;">I</span><span style="padding: 4px 10px;">H2</span><span style="padding: 4px 10px;">• Lista</span><span style="padding: 4px 10px;">Link</span></div>
<textarea rows="5" style="width: 100%; box-sizing: border-box; border: 0; padding: 12px; font: inherit; font-weight: 400; resize: vertical;">[Pełny opis produktu]</textarea>
</div>
</label>
</section>

<section style="background: #FFFFFF; border: 1px solid #E7E5E4; border-radius: 14px; padding: 24px; display: flex; flex-direction: column; gap: 14px;">
<h2 style="margin: 0; font-size: 17px;">Zdjęcia</h2>
<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 12px;">
<div style="aspect-ratio: 1 / 1; border-radius: 10px; background: #E9E5E0; border: 2px solid #C2410C; display: flex; align-items: flex-end; padding: 8px; box-sizing: border-box; font-size: 12px; font-weight: 600;">Główne</div>
<div style="aspect-ratio: 1 / 1; border-radius: 10px; background: #EFECE8;"></div>
<div style="aspect-ratio: 1 / 1; border-radius: 10px; background: #EFECE8;"></div>
<div style="aspect-ratio: 1 / 1; border-radius: 10px; border: 1px dashed #A8A29E; display: flex; align-items: center; justify-content: center; color: #57534E; text-align: center; padding: 8px; box-sizing: border-box;">+ Dodaj zdjęcia</div>
</div>
</section>
</div>

<div style="flex: 1 1 300px; min-width: 0; display: flex; flex-direction: column; gap: 20px;">
<section style="background: #FFFFFF; border: 1px solid #E7E5E4; border-radius: 14px; padding: 20px; display: flex; flex-direction: column; gap: 14px;">
<h2 style="margin: 0; font-size: 16px;">Publikacja</h2>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Status<select style="height: 44px; padding: 0 10px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit; background: #FFFFFF;"><option>Aktywny</option><option>Szkic</option><option>Ukryty</option></select></label>
<label style="display: flex; gap: 10px; align-items: center;"><input type="checkbox" checked style="width: 18px; height: 18px; accent-color: #C2410C;"> Pokaż w „Nowościach”</label>
</section>
<section style="background: #FFFFFF; border: 1px solid #E7E5E4; border-radius: 14px; padding: 20px; display: flex; flex-direction: column; gap: 14px;">
<h2 style="margin: 0; font-size: 16px;">Organizacja</h2>
<div style="display: flex; flex-direction: column; gap: 6px;"><span style="font-weight: 500;">Kategorie</span>
<div style="display: flex; flex-wrap: wrap; gap: 6px; padding: 8px; border: 1px solid #D6D3D1; border-radius: 10px;"><span style="padding: 4px 10px; background: #F5F5F4; border-radius: 999px;">Kubki i filiżanki ×</span><span style="padding: 4px 10px; background: #F5F5F4; border-radius: 999px;">Promocje ×</span></div></div>
</section>
<section style="background: #FFFFFF; border: 1px solid #E7E5E4; border-radius: 14px; padding: 20px; display: flex; flex-direction: column; gap: 14px;">
<h2 style="margin: 0; font-size: 16px;">Cena i magazyn</h2>
<div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px;">
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Cena brutto<input value="49,00" style="height: 44px; padding: 0 12px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit;"></label>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">VAT<select style="height: 44px; padding: 0 10px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit; background: #FFFFFF;"><option>23%</option><option>8%</option><option>5%</option></select></label>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Cena promocyjna<input placeholder="—" style="height: 44px; padding: 0 12px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit; min-width: 0;"></label>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Stan (szt.)<input value="42" style="height: 44px; padding: 0 12px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit; min-width: 0;"></label>
</div>
<span style="font-size: 12px; color: #57534E;">Najniższa cena z 30 dni (Omnibus): [liczona automatycznie]</span>
</section>
<section style="background: #FFFFFF; border: 1px solid #E7E5E4; border-radius: 14px; padding: 20px; display: flex; flex-direction: column; gap: 14px;">
<h2 style="margin: 0; font-size: 16px;">Wysyłka</h2>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Waga (kg)<input value="0,4" style="height: 44px; padding: 0 12px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit;"></label>
<div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px;">
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Dł. (cm)<input value="12" style="height: 44px; padding: 0 10px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit; min-width: 0;"></label>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Szer.<input value="9" style="height: 44px; padding: 0 10px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit; min-width: 0;"></label>
<label style="display: flex; flex-direction: column; gap: 6px; font-weight: 500;">Wys.<input value="11" style="height: 44px; padding: 0 10px; border: 1px solid #D6D3D1; border-radius: 10px; font: inherit; min-width: 0;"></label>
</div>
<span style="font-size: 12px; color: #57534E;">Potrzebne do gabarytu przesyłki Poczty Polskiej</span>
</section>
</div>
</div>
</main>
</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1440,"height":1700}}'>
class Component extends DCLogic {
  renderVals() {
    const items = [
      ['Dashboard','AdminDashboard.dc.html'],['Zamówienia','AdminOrder.dc.html','12'],['Produkty','AdminProducts.dc.html'],['Kategorie','AdminCategories.dc.html'],['Klienci','#'],['Rabaty','#'],['Wysyłka','#'],['Płatności','#'],['Ustawienia','#']
    ];
    const active = 2;
    return {
      nav: items.map((it, i) => ({ label: it[0], href: it[1], badge: it[2] || '', bg: i === active ? '#C2410C' : 'transparent', color: i === active ? '#FFFFFF' : '#E7E5E4' })),
      variants: [
        { name: 'Czarny / 250 ml', sku: 'KUB-250-BLK', price: '45,00', stock: '12', on: true },
        { name: 'Czarny / 350 ml', sku: 'KUB-350-BLK', price: '49,00', stock: '18', on: true },
        { name: 'Biały / 250 ml', sku: 'KUB-250-WHT', price: '45,00', stock: '6', on: true },
        { name: 'Biały / 350 ml', sku: 'KUB-350-WHT', price: '49,00', stock: '4', on: true },
        { name: 'Zielony / 250 ml', sku: 'KUB-250-GRN', price: '45,00', stock: '0', on: false },
        { name: 'Zielony / 350 ml', sku: 'KUB-350-GRN', price: '49,00', stock: '2', on: true }
      ]
    };
  }
}
</script>
</body>
</html>

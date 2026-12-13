# Fotografije za novu verziju (novi/)

Fajlovi još ne postoje; strana ih već traži pod ovim imenima. Dok fajla nema, na strani stoji okvir u boji sa natpisom.
Kad Lidija pošalje fotografije: sačuvati ih ovde pod tačno ovim imenima (JPG, duža strana oko 1600 px, do ~300 KB).

| Fajl            | Gde je na strani                 | Šta je na slici                                   | Odnos strana |
|-----------------|----------------------------------|---------------------------------------------------|--------------|
| `hero.jpg`      | vrh strane, pored naslova        | kabinet, ili Lidija u kabinetu                    | 4:3 položena |
| `prostor-1.jpg` | kartica "Prvi susret"            | kabinet: fotelje, mesto za razgovor               | 4:3 položena |
| `prostor-2.jpg` | kartica "S čim mogu da pomognem" | detalj iz kabineta (biljke, polica, svetlo)       | 4:3 položena |
| `prostor-3.jpg` | kartica "Zakazivanje"            | radni sto ili drugi ugao kabineta                 | 4:3 položena |
| `kontakt.jpg`   | odeljak Kontakt, desno           | ulaz u zgradu / kabinet spolja (da se mesto nađe) | 4:3 položena |

Slika se seče na okvir (`object-fit: cover`), pa ne mora da bude tačno 4:3; bitno je da je glavni motiv u sredini.
Portret u odeljku "O meni" je isti kao na glavnom sajtu (`assets/lidija-300.webp`, `assets/lidija-760.webp`,
`assets/lidija.jpg`).
Posle dodavanja slike: u `index.html` proveriti `alt` tekst i komentar `<!-- SLIKA: ... -->` iznad nje.

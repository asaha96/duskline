// An illustrated railway panorama shared by the opening and the last train home.
export function skyline() {
  let seed = 984
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let wards = ''
  for (let k = 0; k < 3; k++) {
    const color = ['#99454b', '#452838', '#161827'][k]
    for (let x = -50; x < 1650;) {
      const w = 21 + random() * 58
      const h = 40 + random() * 105 + Math.abs(x - 800) * 0.23
      const y = 685 + k * 76 - h
      let windows = ''
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 6; j++)
          if (random() > 0.59)
            windows +=
              '<rect x="' +
              w * (0.16 + i * 0.28) +
              '" y="' +
              (13 + j * 18) +
              '" width="3" height="8" fill="#ffbc60" opacity=".73"/>'
      wards +=
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ')" fill="' +
        color +
        '"><path d="M0 0h' +
        w +
        'V500H0Z"/><path d="M4 0L' +
        w * 0.5 +
        ' -' +
        (15 + random() * 40) +
        ' ' +
        (w - 4) +
        ' 0Z"/>' +
        windows +
        '</g>'
      x += w + 2
    }
  }
  const car =
    '<path fill="#101322" d="M0 0h126l8 9v23H0Z"/><path fill="#ffb95f" d="M5 8h118v10H5Z"/><path stroke="#161826" stroke-width="4" d="M19 6v16m19-16v16m19-16v16m19-16v16m19-16v16m19-16v16"/>'
  const span =
    '<path d="M0 0L0-322l22-21 7-75 6 74 22 20V0Z" fill="#101322"/><path d="M7-313h42M15-289v96m13-96v96m13-96v96" stroke="#ed9357" stroke-width="4"/><circle cx="28" cy="-361" r="5" fill="#ffce79"/>'
  return `<svg aria-hidden="true" class="vista" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
 <defs><linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#111931"/><stop offset=".31" stop-color="#693448"/><stop offset=".65" stop-color="#ff8349"/><stop offset=".85" stop-color="#ffcc67"/></linearGradient>
 <radialGradient id="sunset"><stop stop-color="#fff6b6"/><stop offset=".32" stop-color="#ffbd49"/><stop offset="1" stop-color="#ed5541" stop-opacity="0"/></radialGradient></defs>
 <rect width="1600" height="900" fill="url(#dawn)"/>
 <circle cx="800" cy="586" r="510" fill="url(#sunset)"/>
 <circle cx="800" cy="586" r="170" fill="#ffda81"/>
 <g fill="none" stroke="#ffce87" opacity=".49"><circle cx="800" cy="586" r="198"/><circle cx="800" cy="586" r="289"/><circle cx="800" cy="586" r="294"/></g>
 <g fill="#ffcf90">${Array.from({ length: 170 }, () => `<circle cx="${random() * 1600}" cy="${random() * 516}" r="${random() * 1.6}" opacity="${random()}"/>`).join('')}</g>
 <g class="wisps" fill="#ffb578" opacity=".28">${Array.from({ length: 22 }, () => `<ellipse cx="${random() * 1600}" cy="${404 + random() * 220}" rx="${random() * 259}" ry="${1 + random() * 4}"/>`).join('')}</g>
 ${wards}
 <g fill="none" stroke="#191726" stroke-width="5"><path d="M-9 180Q72 362 179 300Q776 866 1421 300Q1550 390 1660 89"/><path d="M-9 230Q72 434 179 300Q776 926 1421 300Q1550 460 1660 184"/></g>
 <g transform="translate(151 644)">${span}</g><g transform="translate(1393 644)">${span}</g>
 <g class="nightTrain">${Array.from({ length: 6 }, (_, i) => `<g transform="translate(${i * 136},570)">${car}</g>`).join('')}</g>
 <g fill="#101322"><path d="M0 600h1600v23H0Z"/>${Array.from({ length: 12 }, (_, i) => `<path transform="translate(${i * 146} 620)" d="M-4 0h154v98q-72-144-144 0V180H-4Z"/>`).join('')}</g>
 </svg>`
}
export function opening() {
  const title = document.getElementById('opening')
  title.innerHTML =
    skyline() +
    `<div class="screenShade"></div><div class="marque"><div class="sunmark">${document.querySelector('.logo svg').outerHTML}</div><div class="letter">THE LAST TRAIN TO DAWN</div><div class="wordmark">DUSKLINE</div></div>
 <div class="ticket"><button id="enterCity" class="gold">Enter the city &nbsp; →</button><p>1 – 4 PLAYERS &nbsp; / &nbsp; 25 LEVELS</p></div>
 <button id="introSound" class="outline">Play music</button><div class="edition">V.06 &nbsp; / &nbsp; MIDNIGHT LINE</div>`
  title.hidden = false
}
export function endCredits(game, heroes) {
  const seconds = Math.floor(game.time)
  const duration = Math.floor(seconds / 60) + 'm ' + String(seconds % 60).padStart(2, '0') + 's'
  const kills = game.ps.reduce((n, p) => n + p.kills, 0)
  return `<aside class="manifest">
 <div class="letter">Duskline &nbsp; / &nbsp; End of the line</div>
 <h2>First light</h2>
 <p>The last passenger steps onto the platform. For the first time in years, the morning train is on time.</p>
 <div class="journey"><b>25 stops</b><i></i><b>${duration}</b><i></i><b>${kills} kills</b></div>
 <div class="letter">Aboard the dawn express</div>
 <div class="castList">${game.ps.map((p) => `<div><strong>${heroes[p.h].name}</strong><span>${p.kills} kills &nbsp; / &nbsp; ${Math.round(p.damage).toLocaleString()} damage</span></div>`).join('')}</div>
 <div class="creditsBy">Created by <b>asaha96</b> &nbsp; · &nbsp; Narration by ElevenLabs<br>Original procedural art, animation and score</div></aside>`
}

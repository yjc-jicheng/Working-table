/* Original chibi companions. Keep moving parts in separate groups for the widget. */
window.LabPetPeople = (function () {
  'use strict';
  const ink = '#352942', skin = '#ffead9', gold = '#ffcf62';
  const haircuts = {
    hoshino: {
      hair: '#51467d', high: '#9489d1', eye: '#388e96', coat: '#fffefa', trim: '#44b8b2',
      back: '<path fill="#51467d" d="M37 67Q24 91 40 104Q12 99 19 77Q2 54 28 39Z"/>',
      bangs: 'M26 54Q26 20 57 16Q97 14 95 59L84 47L79 33Q76 40 65 43L68 32Q59 45 42 46L49 37Q37 42 33 60Z',
      extras: '<g fill="none" stroke="#483756" stroke-width="2.1"><circle cx="45" cy="55" r="11"/><circle cx="75" cy="55" r="11"/><path d="M56 54Q60 51 64 54"/></g>' +
        '<path fill="#ffcf62" d="M34 22l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/>',
      outfit: '<path fill="#89d8ce" d="M52 72l8 24 8-24"/><path fill="#fffeff" d="M49 73l-1 9 5 1-2 4 9 10 9-10-2-4 5-1-1-9"/><rect x="66" y="88" width="8" height="6" rx="1" fill="#9adbd5"/>'
    },
    tsukimi: {
      hair: '#4988b8', high: '#a0e3fa', eye: '#914784', coat: '#f5f6ff', trim: '#fa9264',
      back: '<path fill="#45629c" d="M28 34Q7 46 20 87L29 78L41 94V42M92 34Q113 46 100 87L91 78L79 94V42"/>' +
        '<circle cx="60" cy="45" r="42" fill="#d9f3ff" stroke-width="3"/><rect x="13" y="40" width="94" height="18" rx="8" fill="#fa9264"/>',
      bangs: 'M26 54L24 40Q29 15 60 15Q94 14 97 48L89 59L82 39L71 44L74 35Q62 44 49 43L51 36L40 44L38 38L34 57Z',
      extras: '<path fill="#ffda74" d="M85 22a10 10 0 1 0 11 13Q81 37 85 22Z"/><path fill="none" stroke="white" stroke-width="4" d="M30 22q6-8 17-11"/>',
      outfit: '<rect x="49" y="79" width="22" height="15" rx="4" fill="#617599"/><path stroke="#b6ffff" stroke-width="3" d="M54 84h11"/><circle cx="55" cy="89" r="2" fill="#ff9d60" stroke="none"/><circle cx="62" cy="89" r="2" fill="#8de5c4" stroke="none"/>'
    },
    sakura: {
      hair: '#df799d', high: '#ffb8c2', eye: '#9860bd', coat: '#715497', trim: '#ffb0ca',
      back: '<path fill="#be5982" d="M34 41Q10 51 18 73Q25 89 9 89Q21 104 41 92L51 57M86 41Q110 51 102 73Q95 89 111 89Q99 104 79 92L69 57"/>',
      bangs: 'M26 62Q16 17 58 16Q101 14 94 63L82 47L83 38Q75 43 63 43L67 37L53 45L55 37Q43 46 40 43L39 37L33 58Z',
      extras: '<path fill="#60447e" d="M11 38Q20 26 32 25Q39 0 70 3L97 12L77 15L88 26Q103 27 109 33Q67 27 11 38Z"/><path fill="#f3a5bf" d="M31 26L35 19Q57 14 84 19L89 26Q63 22 31 26Z"/><path fill="#36294e" d="M11 38Q54 20 109 33Q104 40 84 35Q47 31 31 40Q16 42 11 38Z"/><path fill="#ffda65" d="M81 11l4 9 9 2-9 4-4 8-3-9-9-3 9-3Z"/>',
      outfit: '<path fill="#f89dba" d="M43 74Q55 74 60 80Q65 74 77 74L72 88L60 82L48 88Z"/><circle fill="#ffcf62" cx="60" cy="81" r="4"/><path stroke="#ffce76" d="M45 95q15 5 30 0"/>'
    },
    yuki: {
      hair: '#c4dfef', high: '#fff', eye: '#3587d8', coat: '#40567d', trim: '#95dbfa',
      back: '<path fill="#8fbbda" d="M37 24Q22 4 14 31Q4 62 21 93Q18 76 33 65L41 40Z"/><path fill="#7eabcc" d="M15 108L91 42L101 53L27 113Z"/><path stroke="#33466a" stroke-width="8" d="M95 50L110 35"/><path stroke="#ffdc8c" stroke-width="5" d="M83 43l18 17"/>',
      bangs: 'M26 61Q12 30 39 18L35 11L52 16Q63 7 82 13L78 17Q99 21 100 48L95 45L89 67L82 39L73 46L75 31Q66 44 49 50L54 37L43 44L45 31L31 63Z',
      extras: '<path fill="#4780bd" d="M23 27l16-6-4 9 10 5-18 4Z"/><path stroke="#fff" d="M31 25l4 10m-7-8 10 5m-9 2 8-8"/>',
      outfit: '<path fill="#8accfa" d="M39 79L16 94L37 93L52 80L75 85L82 73L39 71Z"/><path fill="none" stroke="#ffdc8c" stroke-width="3" d="M47 78l27 17M71 80L51 96"/><path stroke="#243257" stroke-width="5" d="M42 94h36"/><rect fill="#ffdc8c" x="55" y="91" width="10" height="6" rx="1"/>'
    },
    sora: {
      hair: '#206878', high: '#5fcaba', eye: '#db783d', coat: '#47617c', trim: '#ffb859',
      back: '<path fill="none" stroke="#38425d" stroke-width="8" d="M20 50C19-7 101-7 100 50"/>',
      bangs: 'M26 57L17 39L23 38L19 24L28 25L27 16L42 18L41 9L55 13L59 5L70 14L83 9L83 17L98 21L94 29L104 32L94 56L88 43L80 38L76 46L67 35L58 43L55 38L42 46L45 37L32 46L32 59Z',
      extras: '<path fill="#67e0cc" stroke="none" d="M48 13l8 13-13 2 11 10-2-7 14-1-8-16Z"/><g fill="#ffc458"><rect x="14" y="39" width="15" height="25" rx="7"/><rect x="91" y="39" width="15" height="25" rx="7"/></g><path stroke="#65538c" stroke-width="5" d="M18 45v13M102 45v13"/><path d="M103 28v-11l10-4v11" fill="none"/><g fill="#ffbf52"><circle cx="100" cy="29" r="3"/><circle cx="110" cy="25" r="3"/></g>',
      outfit: '<path fill="#ffc159" d="M39 73l11 22 10-14 10 14 11-22Z"/><path d="M61 94v-8l7-1" stroke="#fff" fill="none"/><circle fill="#fff" stroke="none" cx="58" cy="94" r="3"/>'
    },
    haru: {
      hair: '#9e533f', high: '#ee9e68', eye: '#7c9941', coat: '#50765d', trim: '#ffdf9a',
      back: '<path fill="#9e533f" d="M55 18Q44-2 76 4L66 8Q59 7 60 17Z"/>',
      bangs: 'M26 61L16 47L23 45Q14 23 38 19L32 12L49 14Q67 7 85 17L94 14L91 24L102 27L96 33L99 45L93 43L88 61L83 43L73 37L75 43L61 35L58 43L55 32Q53 43 39 45L41 36L31 57Z',
      extras: '<path stroke="#ffe8aa" stroke-width="3" d="M82 34l9 6m-12-2 8 6"/>',
      outfit: '<path fill="#fff9ed" d="M46 74l14 21 14-21Z"/><path fill="#cf5c52" d="M54 76l6 7-4 6 4 7 4-7-4-6 6-7Z"/><path fill="#ffda88" d="M67 85l7-1v6l-3 3-4-2Z"/><path stroke="#ffeab9" d="M45 97h30"/>'
    }
  };

  function eye(x,color){return '<g transform="translate('+x+' 55)"><ellipse rx="7" ry="9" fill="#fff" stroke="none"/><ellipse rx="5.8" ry="8" fill="'+color+'" stroke-width="1.5"/><ellipse cy="-2" rx="4" ry="5" fill="'+ink+'" stroke="none"/><path d="M-8-6Q-2-10 7-7" fill="none" stroke-width="2.8"/><g fill="#fff" stroke="none"><circle cx="-2.5" cy="-4" r="2.5"/><circle cx="3" cy="1" r="1.2"/></g></g>'; }
  return function(id){
    if(!Object.prototype.hasOwnProperty.call(haircuts,id))return '';
    const p=haircuts[id];
    const leg='<path fill="#f3efff" d="M45 96h12v14H45Z"/><path fill="'+ink+'" d="M45 105h12v7Q55 115 41 113Q37 109 45 105Z"/><path stroke="'+p.trim+'" d="M44 109h6"/>';
    const arm='<circle fill="'+skin+'" cx="86" cy="92" r="5.5"/><path fill="'+p.coat+'" d="M74 75Q86 75 91 86L80 93L72 83Z"/><path fill="'+p.trim+'" stroke="none" d="M78 90L90 83L92 87L80 94Z"/>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false" stroke="'+ink+'" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+
      p.back+'<g class="pet-step-l">'+leg+'</g><g class="pet-step-r"><g transform="translate(120 0) scale(-1 1)">'+leg+'</g></g>'+
      '<g transform="translate(120 0) scale(-1 1)">'+arm+'</g><path fill="'+p.coat+'" d="M46 69Q60 64 74 69L81 99Q62 105 39 99Z"/>'+p.outfit+
      '<path fill="'+p.hair+'" d="M24 64C4 0 117 0 96 65L86 74L81 65H39L34 73Z"/>'+
      '<path fill="'+skin+'" d="M31 49C14 40 19 67 34 63C42 80 78 80 86 63C101 67 106 40 89 49C89 13 31 13 31 49Z"/>'+
      '<g fill="#ffaba8" stroke="none"><ellipse cx="36" cy="62" rx="6" ry="3"/><ellipse cx="84" cy="62" rx="6" ry="3"/></g>'+
      '<g class="pet-eyes">'+eye(45,p.eye)+eye(75,p.eye)+'</g><path fill="#f5898a" stroke-width="1.7" d="M55 64Q60 66 65 64Q60 73 55 64Z"/>'+
      '<path fill="'+p.hair+'" d="'+p.bangs+'"/><path fill="'+p.high+'" stroke="none" d="M30 33Q34 22 49 21L44 25L47 26L37 29L37 27ZM69 21Q84 22 89 31L80 27L81 25L74 26Z"/>'+
      p.extras+'<g class="pet-paw">'+arm+'</g></svg>';
  };
})();

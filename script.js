(() => {
  "use strict";

  const config = window.ANNIVERSARY_CONFIG;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const scenes = $$(".scene");
  const navButtons = $$(".journey-nav button");
  const bgm = $("#bgm");
  let currentScene = 0;
  let musicWanted = false;
  let toastTimer;

  const palette = {
    rose: "#d98598", pale: "#f7ced4", gold: "#f2c178", cream: "#fff1d6",
    peach: "#eaa383", lilac: "#b8a0d2", night: "#171429"
  };

  function formatDate(dateString) {
    return dateString.replaceAll("-", ".");
  }

  function daysBetween(start, end) {
    const first = new Date(`${start}T00:00:00`);
    const last = new Date(`${end}T00:00:00`);
    return Math.max(1, Math.round((last - first) / 86400000));
  }

  function applyConfig() {
    const { couple, letter } = config;
    const days = daysBetween(couple.startDate, couple.anniversaryDate);
    $("#days-together").textContent = days;
    $(".date-seal span").textContent = days;
    $("#top-date").textContent = `${formatDate(couple.startDate)} — ${formatDate(couple.anniversaryDate)}`;
    $("#est-date").textContent = formatDate(couple.startDate);
    $("#letter-date").textContent = formatDate(couple.anniversaryDate);
    ["#name-a", "#girl-name-a"].forEach(id => $(id).textContent = couple.nameA);
    ["#name-b", "#girl-name-b"].forEach(id => $(id).textContent = couple.nameB);
    $("#letter-title").textContent = letter.title;
    $("#letter-signature").textContent = letter.signature;
    $("#letter-postscript").textContent = letter.postscript;
    $("#letter-body").innerHTML = letter.body.split(/\n\s*\n/).map(paragraph =>
      `<p>${escapeHTML(paragraph).replaceAll("\n", "<br>")}</p>`
    ).join("");
    if (config.musicFile) {
      bgm.src = config.musicFile;
      bgm.volume = config.musicVolume ?? 0.32;
    }
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>'"]/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    })[char]);
  }

  function toast(message) {
    const element = $("#toast");
    element.textContent = message;
    element.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.hidden = true, 2800);
  }

  async function toggleMusic(force) {
    if (!config.musicFile) {
      toast("请先在 config.js 中设置音乐文件");
      return;
    }
    musicWanted = typeof force === "boolean" ? force : !musicWanted;
    if (musicWanted) {
      try {
        await bgm.play();
      } catch (error) {
        musicWanted = false;
        toast("音乐暂未播放，请检查 assets/music 中的文件");
      }
    } else {
      bgm.pause();
    }
    updateMusicButton();
  }

  function updateMusicButton() {
    const button = $("#music-toggle");
    button.innerHTML = `<svg><use href="#${musicWanted ? "icon-music" : "icon-muted"}"></use></svg>`;
    button.setAttribute("aria-label", musicWanted ? "关闭音乐" : "开启音乐");
    button.title = musicWanted ? "关闭音乐" : "开启音乐";
  }

  function resizeFullCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height, dpr };
  }

  function heartPath(ctx, x, y, size) {
    ctx.beginPath();
    ctx.moveTo(x, y + size * .3);
    ctx.bezierCurveTo(x - size * 1.1, y - size * .35, x - size * .55, y - size * 1.05, x, y - size * .45);
    ctx.bezierCurveTo(x + size * .55, y - size * 1.05, x + size * 1.1, y - size * .35, x, y + size * .3);
    ctx.closePath();
  }

  function starPath(ctx, x, y, outer, inner = outer * .42, points = 4) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 ? inner : outer;
      const angle = -Math.PI / 2 + i * Math.PI / points;
      const px = x + Math.cos(angle) * radius;
      const py = y + Math.sin(angle) * radius;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  /* 首页与信件的轻柔漂浮粒子 */
  function createAmbient(canvas, mode) {
    let raf = 0;
    let running = false;
    let particles = [];
    let startTime = 0;

    function reset(width, height) {
      const count = mode === "letter" ? 24 : 55;
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: mode === "letter" ? 3 + Math.random() * 5 : .6 + Math.random() * 1.8,
        speed: .08 + Math.random() * .22,
        drift: Math.random() * Math.PI * 2,
        alpha: .12 + Math.random() * .38,
        spin: Math.random() * Math.PI * 2,
        kind: i % 7 === 0 ? "heart" : i % 4 === 0 ? "star" : "dot"
      }));
    }

    function frame(now) {
      if (!running) return;
      if (!startTime) startTime = now;
      const { ctx, width, height } = resizeFullCanvas(canvas);
      if (!particles.length) reset(width, height);
      ctx.clearRect(0, 0, width, height);
      const t = (now - startTime) / 1000;
      particles.forEach(p => {
        if (mode === "letter") {
          p.y += p.speed;
          p.x += Math.sin(t + p.drift) * .14;
          p.spin += .004;
          if (p.y > height + 15) { p.y = -15; p.x = Math.random() * width; }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.spin);
          ctx.fillStyle = `rgba(198,107,130,${p.alpha})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * .45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          p.y -= p.speed * .22;
          p.x += Math.sin(t * .3 + p.drift) * .05;
          if (p.y < -8) p.y = height + 8;
          const pulse = .6 + Math.sin(t * 1.2 + p.drift) * .4;
          ctx.fillStyle = `rgba(173,105,126,${p.alpha * pulse})`;
          if (p.kind === "star") {
            starPath(ctx, p.x, p.y, p.size * 2.2);
            ctx.fill();
          } else if (p.kind === "heart") {
            heartPath(ctx, p.x, p.y, p.size * 1.6);
            ctx.fill();
          } else {
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
          }
        }
      });
      raf = requestAnimationFrame(frame);
    }

    return {
      start() { if (!running) { running = true; particles = []; startTime = 0; raf = requestAnimationFrame(frame); } },
      stop() { running = false; cancelAnimationFrame(raf); }
    };
  }

  /* 像素小屋 */
  function createRoom() {
    const canvas = $("#room-canvas");
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const dialogue = $("#room-dialogue");
    const giveButton = $("#give-flower");
    const nextButton = $(".room-controls .next-scene");
    const quest = $("#room-quest-text");
    let raf = 0;
    let running = false;
    let selected = 0;
    let scriptPhase = -1;
    let phaseAt = 0;
    let autoTimer;
    let lastTime = 0;
    let handoffAt = 0;
    let girls = [];

    function resetGirls() {
      girls = [
        { x: 380, y: 425, target: null, direction: 1, style: 0, hasFlower: false, walking: false },
        { x: 625, y: 405, target: null, direction: -1, style: 1, hasFlower: false, walking: false }
      ];
    }

    function rect(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }

    function line(x1, y1, x2, y2, color, width = 2) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(Math.round(x1), Math.round(y1)); ctx.lineTo(Math.round(x2), Math.round(y2)); ctx.stroke();
    }

    function drawPlant(x, y, scale = 1, flowers = false) {
      ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
      rect(-13, -5, 26, 7, "#9b533d"); rect(-10, 2, 20, 18, "#c4774f"); rect(-7, 20, 14, 3, "#8a4939");
      const leaves = [[-3,-12,-17,-33],[2,-13,17,-37],[-2,-20,-8,-45],[5,-17,8,-48],[-5,-10,-25,-21],[6,-8,26,-23]];
      leaves.forEach((l, i) => {
        line(l[0],l[1],l[2],l[3], i % 2 ? "#527044" : "#395c3c", 5);
        rect(l[2]-3,l[3]-3,7,7, i % 2 ? "#719054" : "#4f7747");
      });
      if (flowers) {
        [[-17,-34],[17,-38],[8,-48]].forEach(([fx,fy], i) => {
          rect(fx-4,fy-3,8,6,i%2 ? "#f0b0ae" : "#e7c37e"); rect(fx-1,fy-5,3,10,"#f5d7b0");
        });
      }
      ctx.restore();
    }

    function drawWindow(x, y, w, h, now) {
      rect(x-7,y-7,w+14,h+14,"#704439");
      rect(x,y,w,h,"#312e58");
      rect(x+4,y+4,w-8,h-8,"#454b78");
      const grad = ctx.createLinearGradient(0,y,0,y+h);
      grad.addColorStop(0,"#33365e"); grad.addColorStop(1,"#8a7290");
      ctx.fillStyle = grad; ctx.fillRect(x+4,y+4,w-8,h-8);
      ctx.fillStyle = "#f7deb0";
      [[.18,.25],[.74,.18],[.56,.43],[.86,.58],[.31,.61]].forEach(([sx,sy],i) => {
        const a = .5 + Math.sin(now*.002+i)*.35;
        ctx.globalAlpha = a; ctx.fillRect(x+w*sx,y+h*sy,2,2);
      });
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(x+w*.77,y+h*.28,12,0,Math.PI*2); ctx.fillStyle="#f6ddb0"; ctx.fill();
      ctx.beginPath(); ctx.arc(x+w*.81,y+h*.24,12,0,Math.PI*2); ctx.fillStyle="#3b3d68"; ctx.fill();
      rect(x+w/2-3,y,6,h,"#704439"); rect(x,y+h/2-3,w,6,"#704439");
      rect(x-10,y+h,w+20,8,"#8e5942");
      // 柔软的豆沙色窗帘，不使用任何节日装饰。
      rect(x-15,y-11,12,h+18,"#a85662"); rect(x+w+3,y-11,12,h+18,"#a85662");
      for(let i=0;i<3;i++) { rect(x-13+i*4,y-7,2,h+8,"#c87478"); rect(x+w+5+i*4,y-7,2,h+8,"#c87478"); }
      line(x-18,y-13,x+w+18,y-13,"#5e3e39",4);
    }

    function drawFireplace(now) {
      rect(143,115,140,160,"#7c5549");
      rect(150,121,126,148,"#b99a7b");
      for (let y=128;y<244;y+=20) {
        for(let x=153+(y%40?0:10);x<272;x+=28) { rect(x,y,24,15,"#c6a789"); rect(x,y+15,24,3,"#8e725f"); }
      }
      rect(133,107,160,15,"#69473e"); rect(139,103,148,7,"#d19a68");
      rect(174,191,79,77,"#5a3b37");
      ctx.fillStyle="#3c3031"; ctx.beginPath(); ctx.arc(213,196,39,Math.PI,0); ctx.fill(); ctx.fillRect(174,194,79,74);
      rect(163,264,111,12,"#6d493e");
      line(187,253,237,239,"#704331",8); line(191,239,238,255,"#704331",8);
      const flicker = Math.sin(now*.015)*4;
      ctx.fillStyle="#e97b45"; ctx.beginPath(); ctx.moveTo(191,249); ctx.quadraticCurveTo(181,224,204,204+flicker); ctx.quadraticCurveTo(207,226,214,214); ctx.quadraticCurveTo(240,232,231,251); ctx.fill();
      ctx.fillStyle="#f7c665"; ctx.beginPath(); ctx.moveTo(202,250); ctx.quadraticCurveTo(194,235,211,221-flicker*.4); ctx.quadraticCurveTo(229,238,221,250); ctx.fill();
      rect(188,251,47,5,"#f3a34e");
      // 壁炉台上的书、相框与蜡烛。
      rect(153,89,34,13,"#80515b"); rect(158,83,30,6,"#d8a765");
      rect(226,72,31,30,"#70493e"); rect(230,76,23,22,"#f1d6ad");
      ctx.fillStyle="#c78182"; ctx.beginPath(); ctx.arc(241,85,5,0,Math.PI*2); ctx.fill();
      rect(201,81,5,22,"#f1d9a0"); rect(198,100,12,4,"#81574a");
      rect(199,77,9,5,"#f2aa58");
    }

    function drawKitchen() {
      // 右侧书柜和厨房。
      rect(735,71,89,119,"#72493b"); rect(741,77,77,105,"#9c6547");
      for(let y=104;y<177;y+=32) rect(738,y,83,5,"#674439");
      const bookColors=["#c87a67","#d4ac6a","#6e8190","#9b6d8c","#738362"];
      for(let row=0;row<3;row++) for(let i=0;i<6;i++) {
        const h=14+(i*5+row*3)%12;
        rect(747+i*11,101+row*32-h,8,h,bookColors[(i+row)%bookColors.length]);
        rect(749+i*11,101+row*32-h+3,4,2,"#ead6ac");
      }
      rect(705,196,213,84,"#8b5544"); rect(695,187,228,14,"#e0ad75");
      rect(713,205,57,64,"#b87752"); rect(776,205,57,64,"#b87752"); rect(839,205,70,64,"#b87752");
      [741,804,874].forEach(x=>rect(x-4,215,8,4,"#e6bf80"));
      rect(845,150,62,37,"#d8c2a2"); rect(851,156,50,28,"#9cb0aa");
      rect(861,142,5,10,"#70544b"); rect(880,137,5,15,"#70544b");
      // 炉灶、水壶与杯子。
      rect(719,173,64,14,"#5b4944"); [730,760].forEach(x=>{ctx.strokeStyle="#b69b7d";ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,179,9,0,Math.PI*2);ctx.stroke();});
      rect(786,157,28,27,"#718481"); rect(791,151,18,7,"#536967");
      ctx.strokeStyle="#536967";ctx.lineWidth=4;ctx.beginPath();ctx.arc(813,168,10,-Math.PI/2,Math.PI/2);ctx.stroke();
      rect(811,165,15,5,"#536967");
      rect(862,175,13,11,"#e6c0ae"); rect(875,177,5,7,"#8b5544");
      // 冰箱。
      rect(918,115,37,163,"#d8c6ad"); rect(921,122,31,58,"#ead9bd"); rect(921,184,31,90,"#e2cfb2");
      rect(926,159,3,15,"#937967"); rect(926,190,3,17,"#937967");
      rect(935,144,8,7,"#c67c71"); rect(929,207,9,6,"#7e9b91");
    }

    function drawSofaAndTable(now) {
      // 地毯。
      rect(306,352,293,105,"#9e5e60"); rect(314,359,277,91,"#d59a85"); rect(324,369,257,71,"#e5b79a");
      for(let x=329;x<580;x+=18){rect(x,369,8,3,"#f0d3ad");rect(x,437,8,3,"#f0d3ad");}
      // 沙发。
      rect(337,245,203,83,"#744b45"); rect(344,237,189,77,"#c77c6d");
      rect(350,247,80,50,"#dc9380"); rect(435,247,88,50,"#d48b79");
      rect(331,260,24,64,"#b96c62"); rect(527,260,24,64,"#b96c62");
      rect(346,303,195,25,"#b96c62"); rect(355,326,12,15,"#65443e"); rect(520,326,12,15,"#65443e");
      // 抱枕与针织毯。
      rect(365,257,37,33,"#f0c3a1"); rect(371,263,25,4,"#df9e86");
      rect(471,253,39,37,"#9d7990"); rect(476,258,4,27,"#c4a2b2");
      for(let y=285;y<315;y+=6) rect(432,y,88,3,"#edbaa0");
      // 茶几和一周年小蛋糕。
      rect(403,340,105,15,"#6f483b"); rect(412,354,8,28,"#604039"); rect(494,354,8,28,"#604039");
      rect(397,335,117,9,"#9e6848");
      ctx.fillStyle="#efd2ad";ctx.beginPath();ctx.ellipse(455,332,36,8,0,0,Math.PI*2);ctx.fill();
      rect(431,313,48,18,"#e9b58f");ctx.fillStyle="#f8dbc0";ctx.beginPath();ctx.ellipse(455,313,24,7,0,0,Math.PI*2);ctx.fill();
      rect(429,311,52,6,"#f4d2b7");
      for(let x=438;x<477;x+=13) rect(x,316,5,4,"#c8757e");
      rect(453,297,4,14,"#efc26f");
      const f=Math.sin(now*.02)*2;rect(452,292+f,6,7,"#f5b34f");rect(454,292+f,2,4,"#fff0a4");
      rect(417,326,13,7,"#f1ddbd");rect(481,325,13,8,"#f1ddbd");
    }

    function drawRoom(now) {
      // 墙与木地板。
      rect(0,0,960,292,"#b77954");
      for(let y=30;y<278;y+=27) { rect(0,y,960,3,"#9b6049"); for(let x=(y%54?0:35);x<960;x+=74) rect(x,y-25,3,25,"#a86b4e"); }
      rect(0,0,960,25,"#553b37"); rect(0,24,960,8,"#d09a68");
      rect(34,23,15,265,"#704a3e"); rect(304,24,15,263,"#704a3e"); rect(674,24,16,264,"#704a3e");
      rect(0,277,960,18,"#69473d");
      rect(0,292,960,248,"#b97950");
      for(let y=295;y<540;y+=28) { rect(0,y,960,3,"#8f5944"); for(let x=((y/28)%2)*45;x<960;x+=91) rect(x,y+3,3,25,"#a36749"); }
      for(let y=305;y<535;y+=56) for(let x=15;x<950;x+=140) rect(x,y,62,2,"#c88b5b");
      // 左侧楼梯。
      rect(4,37,121,236,"#68473f");
      for(let i=0;i<9;i++){rect(11,53+i*24,108-i*5,13,"#a46c4b");rect(11,64+i*24,108-i*5,6,"#5e4039");}
      line(14,41,119,236,"#d09a67",7);line(25,36,128,229,"#67453b",5);
      // 小窗户、挂钟与画。
      drawWindow(347,64,143,112,now);
      drawWindow(527,64,116,112,now);
      rect(89,92,36,40,"#66473e");ctx.fillStyle="#efdbb0";ctx.beginPath();ctx.arc(107,112,15,0,Math.PI*2);ctx.fill();
      line(107,112,107,101,"#78534a",2);line(107,112,116,116,"#78534a",2);
      rect(540,199,82,51,"#754a3e");rect(546,205,70,39,"#eed1a3");
      rect(552,229,58,10,"#83906a");rect(552,218,25,11,"#d89979");rect(582,211,28,18,"#a49bb0");
      drawFireplace(now);
      drawKitchen();
      // 台灯。
      rect(578,271,6,59,"#68453d");rect(566,327,31,6,"#68453e");
      ctx.fillStyle="#f0c47d";ctx.beginPath();ctx.moveTo(561,269);ctx.lineTo(570,234);ctx.lineTo(595,234);ctx.lineTo(604,269);ctx.fill();
      rect(560,268,45,5,"#a76b4d");rect(573,240,4,24,"#f7d89b");
      // 餐桌一角与椅子。
      rect(742,325,159,21,"#774a3b");rect(753,345,13,100,"#654139");rect(877,345,13,100,"#654139");
      rect(734,318,175,12,"#a56c48");
      ctx.fillStyle="#e9c6a1";ctx.beginPath();ctx.ellipse(817,319,47,12,0,0,Math.PI*2);ctx.fill();
      drawPlant(817,316,.58,true);
      rect(711,354,19,77,"#735044");rect(704,354,34,11,"#97634a");rect(704,420,34,10,"#97634a");
      rect(910,354,19,77,"#735044");rect(902,354,34,11,"#97634a");rect(902,420,34,10,"#97634a");
      drawSofaAndTable(now);
      // 入口小门与地垫。
      rect(58,340,99,149,"#68463d");rect(66,349,83,139,"#9f6949");
      ctx.fillStyle="#70493e";ctx.beginPath();ctx.arc(107,367,34,Math.PI,0);ctx.fill();ctx.fillRect(73,365,68,123);
      rect(80,384,54,42,"#c18a56");rect(80,435,54,45,"#b67c50");rect(104,381,5,99,"#68463d");
      rect(127,427,6,6,"#e4bc74");rect(42,485,140,18,"#6a453d");rect(49,488,126,12,"#d5a77e");
      // 丰富的小物件与绿植。
      drawPlant(42,306,1.1,false); drawPlant(292,281,.8,true); drawPlant(668,297,.8,false);
      drawPlant(203,395,.95,true); drawPlant(933,457,1.05,false); drawPlant(600,463,.8,false);
      rect(249,316,35,38,"#815344");rect(254,322,25,25,"#d8b789");
      ctx.fillStyle="#88634f";ctx.beginPath();ctx.arc(266,334,8,0,Math.PI*2);ctx.fill();
      // 地毯上的书和茶杯。
      rect(636,430,46,9,"#73576c");rect(631,439,50,8,"#d29a70");rect(640,425,34,5,"#e9c99e");
      rect(695,462,17,13,"#eed0b0");rect(711,465,6,8,"#9c684f");
      // 打盹的小猫。
      ctx.fillStyle="#d7b18c";ctx.beginPath();ctx.ellipse(351,403,26,12,0,0,Math.PI*2);ctx.fill();
      rect(329,386,22,18,"#d7b18c");
      ctx.fillStyle="#d7b18c";ctx.beginPath();ctx.moveTo(329,389);ctx.lineTo(331,378);ctx.lineTo(339,387);ctx.lineTo(347,378);ctx.lineTo(351,393);ctx.fill();
      line(334,395,339,395,"#5d4942",2);line(343,395,347,395,"#5d4942",2);
      ctx.strokeStyle="#b98c6b";ctx.lineWidth=5;ctx.beginPath();ctx.arc(372,398,14,-1,2);ctx.stroke();
      // 前景暖光。
      const glow=ctx.createRadialGradient(213,235,15,213,235,150);glow.addColorStop(0,"rgba(255,190,92,.16)");glow.addColorStop(1,"rgba(255,190,92,0)");ctx.fillStyle=glow;ctx.fillRect(60,90,300,300);
    }

    function drawGirl(girl, now) {
      const walkFrame = girl.walking ? Math.floor(now / 130) % 4 : 0;
      const bob = girl.walking ? (walkFrame % 2) : Math.sin(now * .003 + girl.style) * .45;
      ctx.save();
      ctx.translate(Math.round(girl.x), Math.round(girl.y + bob));
      ctx.scale(girl.direction * 2, 2);
      // 阴影单独绘制，避免随朝向翻转造成视觉跳动。
      ctx.restore();
      ctx.fillStyle="rgba(71,43,40,.22)";ctx.beginPath();ctx.ellipse(girl.x,girl.y+2,21,6,0,0,Math.PI*2);ctx.fill();
      ctx.save();ctx.translate(Math.round(girl.x),Math.round(girl.y+bob));ctx.scale(girl.direction*2,2);
      const skin="#f3c6a2", skinShade="#dea886";
      const hair=girl.style===0?"#6a4037":"#38313e";
      const hairLight=girl.style===0?"#8d5745":"#5a485d";
      const dress=girl.style===0?"#c86e72":"#8e78a6";
      const dressLight=girl.style===0?"#e79b8d":"#b7a0c2";
      // 后发、发型和发饰。
      if(girl.style===0){rectLocal(-11,-31,22,17,hair);rectLocal(-14,-28,5,17,hair);rectLocal(9,-27,5,18,hair);rectLocal(9,-30,8,8,hairLight);}
      else {rectLocal(-12,-31,24,16,hair);rectLocal(-16,-30,8,8,hair);rectLocal(8,-30,8,8,hair);rectLocal(-13,-23,4,12,hair);rectLocal(9,-23,4,12,hair);}
      // 腿和鞋，走动时交替迈步。
      const legShift=girl.walking?(walkFrame%2?2:-2):0;
      rectLocal(-7,-7,5,7+legShift,skinShade);rectLocal(3,-7,5,7-legShift,skinShade);
      rectLocal(-8,-2+legShift,7,3,"#593e42");rectLocal(2,-2-legShift,7,3,"#593e42");
      // 裙子与围裙。
      rectLocal(-9,-18,18,13,dress);rectLocal(-11,-9,22,5,dress);rectLocal(-8,-17,16,4,dressLight);
      rectLocal(-5,-13,10,7,girl.style===0?"#edb0a0":"#cbb5d4");rectLocal(-1,-16,2,9,"#f4d2b4");
      // 手臂。
      rectLocal(-13,-17,4,11,skin);rectLocal(9,-17,4,11,skin);
      rectLocal(-12,-18,4,5,dressLight);rectLocal(8,-18,4,5,dressLight);
      // 脸、刘海、眼睛和腮红。
      rectLocal(-9,-29,18,14,skin);rectLocal(-8,-32,16,6,hair);
      rectLocal(-8,-29,5,4,hair);rectLocal(0,-30,4,3,hair);rectLocal(6,-28,3,4,hair);
      rectLocal(-5,-22,2,2,"#44363a");rectLocal(4,-22,2,2,"#44363a");
      rectLocal(-7,-18,3,2,"#eaa095");rectLocal(5,-18,3,2,"#eaa095");
      rectLocal(-1,-18,2,1,"#ba776f");
      if(girl.style===0){rectLocal(-12,-34,7,4,"#e8a38f");rectLocal(-15,-33,4,3,"#d47a78");}
      else {rectLocal(7,-34,6,3,"#c7add4");rectLocal(10,-35,3,5,"#a485b8");}
      // 小花束随人物一起移动。
      if(girl.hasFlower){
        rectLocal(10,-14,2,12,"#4d744b");
        rectLocal(8,-17,7,6,"#e7959f");rectLocal(10,-19,3,10,"#f5c0bc");
        rectLocal(13,-16,6,5,"#f1c477");rectLocal(15,-17,2,7,"#fff0c1");
        rectLocal(9,-10,6,3,"#e7c69e");
      }
      ctx.restore();
      // 名字牌。
      ctx.font="10px sans-serif";const name=girl.style===0?config.couple.nameA:config.couple.nameB;
      const labelW=Math.max(34,ctx.measureText(name).width+14);
      ctx.fillStyle="rgba(255,244,213,.88)";ctx.fillRect(girl.x-labelW/2,girl.y-82,labelW,17);
      ctx.fillStyle="#68483f";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(name,girl.x,girl.y-73);
    }

    function rectLocal(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}

    function updateGirls(dt, now) {
      girls.forEach(girl => {
        girl.walking = false;
        if (!girl.target) return;
        const dx = girl.target.x - girl.x;
        const dy = girl.target.y - girl.y;
        const distance = Math.hypot(dx, dy);
        if (distance < 3) {
          girl.x = girl.target.x; girl.y = girl.target.y; girl.target = null;
        } else {
          const step = Math.min(distance, dt * .085);
          girl.x += dx / distance * step;
          girl.y += dy / distance * step;
          girl.direction = dx >= 0 ? 1 : -1;
          girl.walking = true;
        }
      });

      if (scriptPhase === 0 && !girls[0].target && !girls[1].target) {
        scriptPhase = 1; phaseAt = now;
        girls[0].direction = 1; girls[1].direction = -1;
        quest.textContent = "这束花，想送给最重要的你";
      } else if (scriptPhase === 1 && now - phaseAt > 850) {
        scriptPhase = 2; phaseAt = now; handoffAt = now;
        girls[0].hasFlower = false; girls[1].hasFlower = true;
      } else if (scriptPhase === 2 && now - phaseAt > 800) {
        scriptPhase = 3;
        dialogue.hidden = false;
        nextButton.hidden = false;
        giveButton.hidden = true;
        quest.textContent = "一周年快乐，很高兴遇见你";
      }
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(40, now - (lastTime || now));
      lastTime = now;
      updateGirls(dt, now);
      drawRoom(now);
      // 递出花朵时，在两人之间出现短暂的小心意。
      if (scriptPhase === 2 && now - handoffAt < 800) {
        const p = (now - handoffAt) / 800;
        ctx.fillStyle="#f3b0b5";heartPath(ctx,(girls[0].x+girls[1].x)/2,girls[0].y-83-p*22,7);ctx.fill();
      }
      girls.slice().sort((a,b)=>a.y-b.y).forEach(girl=>drawGirl(girl,now));
      raf = requestAnimationFrame(frame);
    }

    function play() {
      clearTimeout(autoTimer);
      resetGirls();
      dialogue.hidden = true;
      nextButton.hidden = true;
      giveButton.hidden = false;
      girls[0].hasFlower = true;
      girls[0].target = { x: 556, y: 423 };
      girls[1].target = { x: 610, y: 411 };
      scriptPhase = 0;
      quest.textContent = "正在把这一年的心意送给你…";
    }

    canvas.addEventListener("pointerdown", event => {
      if (scriptPhase >= 0 && scriptPhase < 3) return;
      clearTimeout(autoTimer);
      const bounds = canvas.getBoundingClientRect();
      const x = (event.clientX - bounds.left) * canvas.width / bounds.width;
      const y = (event.clientY - bounds.top) * canvas.height / bounds.height;
      const girl = girls[selected];
      if (!girl) return;
      girl.target = { x: Math.max(175, Math.min(875, x)), y: Math.max(360, Math.min(495, y)) };
      dialogue.hidden = true;
      quest.textContent = `${selected === 0 ? config.couple.nameA : config.couple.nameB}正在走过去`;
    });

    $$("[data-girl]").forEach(button => button.addEventListener("click", () => {
      selected = Number(button.dataset.girl);
      $$("[data-girl]").forEach(item => item.classList.toggle("selected", item === button));
      clearTimeout(autoTimer);
      quest.textContent = `点击地面，让${selected === 0 ? config.couple.nameA : config.couple.nameB}走过去`;
    }));
    giveButton.addEventListener("click", play);
    $("#room-replay").addEventListener("click", play);

    return {
      start() {
        running = true; lastTime = 0; scriptPhase = -1;
        resetGirls(); dialogue.hidden = true; nextButton.hidden = true; giveButton.hidden = false;
        quest.textContent = "点击地面，陪我们走一小段路";
        cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
        clearTimeout(autoTimer);
        autoTimer = setTimeout(() => { if (running && scriptPhase === -1) play(); }, 3500);
      },
      stop() { running = false; cancelAnimationFrame(raf); clearTimeout(autoTimer); }
    };
  }

  /* 两个小女孩围桌庆祝，蛋糕上为数字 1 蜡烛。 */
  function createCake() {
    const bgCanvas = $("#cake-canvas");
    const canvas = $("#celebration-canvas");
    const ctx = canvas.getContext("2d");
    let raf = 0, running = false, startTime = 0, wishAt = 0;
    let particles = [], bursts = [];

    function seedParticles() {
      particles = Array.from({length: 90}, (_, i) => ({
        angle: Math.random()*Math.PI*2,
        radius: 100+Math.random()*290,
        y: 70+Math.random()*390,
        speed: (.08+Math.random()*.18)*(i%2?1:-1),
        size: 1+Math.random()*2.5,
        color: [palette.rose,palette.gold,palette.lilac,palette.pale][i%4],
        heart: i%11===0
      }));
    }

    function drawBackground(now, width, height, bctx) {
      bctx.clearRect(0,0,width,height);
      for(let i=0;i<45;i++) {
        const x=(i*197.3)%width, y=(i*i*31.7)%height;
        const a=.15+(Math.sin(now*.0015+i)+1)*.12;
        bctx.fillStyle=`rgba(244,207,181,${a})`;
        if(i%6===0){starPath(bctx,x,y,2.5);bctx.fill();}
        else{bctx.beginPath();bctx.arc(x,y,1,0,Math.PI*2);bctx.fill();}
      }
    }

    function drawSeatedGirl(x, y, style, facing, now) {
      const bob = Math.sin(now*.002+style)*2;
      ctx.save();ctx.translate(x,y+bob);ctx.scale(facing,1);
      // 椅子与坐姿裙摆。
      ctx.strokeStyle="#8a5c59";ctx.lineWidth=12;ctx.lineCap="round";
      ctx.beginPath();ctx.moveTo(-43,-60);ctx.lineTo(-43,99);ctx.moveTo(-40,48);ctx.lineTo(36,48);ctx.lineTo(43,101);ctx.stroke();
      ctx.fillStyle=style===0?"#b96575":"#85709e";
      ctx.beginPath();ctx.moveTo(-34,-31);ctx.quadraticCurveTo(6,-47,34,-14);ctx.lineTo(51,50);ctx.lineTo(-40,50);ctx.closePath();ctx.fill();
      ctx.fillStyle=style===0?"#df93a0":"#b09ac2";
      ctx.beginPath();ctx.moveTo(-28,-24);ctx.quadraticCurveTo(0,-35,24,-12);ctx.lineTo(30,20);ctx.lineTo(-28,20);ctx.closePath();ctx.fill();
      // 小腿与鞋。
      ctx.strokeStyle="#e8b899";ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(16,43);ctx.lineTo(24,85);ctx.stroke();
      ctx.fillStyle="#493848";ctx.beginPath();ctx.ellipse(34,88,18,8,.2,0,Math.PI*2);ctx.fill();
      // 手臂轻轻搭向桌面。
      ctx.strokeStyle="#efc2a4";ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(20,-18);ctx.lineTo(59,16);ctx.lineTo(88,7);ctx.stroke();
      // 头发轮廓。
      const hair=style===0?"#5a383b":"#332c40", light=style===0?"#86514c":"#59445f";
      ctx.fillStyle=hair;ctx.beginPath();ctx.arc(-2,-93,57,0,Math.PI*2);ctx.fill();
      if(style===0){ctx.beginPath();ctx.arc(-48,-97,22,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(43,-102,20,0,Math.PI*2);ctx.fill();}
      else{ctx.beginPath();ctx.arc(-46,-126,21,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(39,-128,21,0,Math.PI*2);ctx.fill();}
      // 脸。
      ctx.fillStyle="#f2c6a9";ctx.beginPath();ctx.ellipse(4,-87,43,45,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=hair;ctx.beginPath();ctx.arc(-3,-107,43,Math.PI,Math.PI*2);ctx.lineTo(40,-93);ctx.quadraticCurveTo(20,-103,14,-119);ctx.quadraticCurveTo(3,-94,-12,-116);ctx.quadraticCurveTo(-20,-95,-39,-99);ctx.closePath();ctx.fill();
      ctx.strokeStyle=light;ctx.lineWidth=5;ctx.beginPath();ctx.arc(-9,-107,27,3.5,5.4);ctx.stroke();
      // 眼睛会偶尔眨一下。
      const blink=Math.sin(now*.0013+style*2)>.985;
      ctx.strokeStyle="#4b3641";ctx.fillStyle="#4b3641";ctx.lineWidth=3;
      [-13,20].forEach(ex=>{if(blink){ctx.beginPath();ctx.moveTo(ex-3,-84);ctx.lineTo(ex+3,-84);ctx.stroke();}else{ctx.beginPath();ctx.ellipse(ex,-84,3,5,0,0,Math.PI*2);ctx.fill();}});
      ctx.fillStyle="#e89c9b";ctx.globalAlpha=.45;ctx.beginPath();ctx.ellipse(-24,-70,9,5,0,0,Math.PI*2);ctx.ellipse(31,-70,9,5,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      ctx.strokeStyle="#b66f70";ctx.lineWidth=2;ctx.beginPath();ctx.arc(5,-72,8,.2,Math.PI-.2);ctx.stroke();
      // 发饰。
      ctx.fillStyle=style===0?"#f0b0ac":"#d6b6df";
      const bx=style===0?-42:36,by=-125;
      for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(bx+Math.cos(i*1.256)*7,by+Math.sin(i*1.256)*7,6,3,i*1.256,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle=palette.gold;ctx.beginPath();ctx.arc(bx,by,3,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }

    function drawCake(now) {
      // 桌布和桌子。
      ctx.fillStyle="rgba(10,8,25,.22)";ctx.beginPath();ctx.ellipse(480,471,295,30,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#a76c71";ctx.beginPath();ctx.moveTo(252,335);ctx.lineTo(708,335);ctx.lineTo(670,492);ctx.quadraticCurveTo(480,520,290,492);ctx.closePath();ctx.fill();
      for(let x=300;x<700;x+=38){ctx.strokeStyle="rgba(255,220,202,.1)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,356);ctx.lineTo(x-12,485);ctx.stroke();}
      ctx.fillStyle="#d8a28e";ctx.beginPath();ctx.ellipse(480,340,245,63,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#f0c5aa";ctx.beginPath();ctx.ellipse(480,329,245,58,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#f9dfc0";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(480,329,230,48,0,0,Math.PI*2);ctx.stroke();
      // 瓷盘。
      ctx.fillStyle="#d6afba";ctx.beginPath();ctx.ellipse(480,343,133,25,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff0dc";ctx.beginPath();ctx.ellipse(480,336,130,25,0,0,Math.PI*2);ctx.fill();
      // 两层周年蛋糕。
      ctx.fillStyle="#d89091";ctx.fillRect(375,268,210,65);
      ctx.fillStyle="#f3c2b0";ctx.fillRect(375,269,210,15);
      ctx.fillStyle="#ffe1c8";ctx.beginPath();ctx.ellipse(480,269,105,27,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff0d9";ctx.fillRect(375,260,210,16);
      for(let x=383;x<580;x+=24){ctx.beginPath();ctx.arc(x,275,12,0,Math.PI);ctx.fill();}
      ctx.fillStyle="#e7a4a0";ctx.fillRect(403,212,154,51);
      ctx.fillStyle="#ffe5ca";ctx.beginPath();ctx.ellipse(480,213,77,22,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="#fff2dc";ctx.fillRect(403,207,154,15);
      for(let x=410;x<556;x+=23){ctx.beginPath();ctx.arc(x,220,11,0,Math.PI);ctx.fill();}
      // 水果和小花点缀。
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,x=480+Math.cos(a)*83,y=334+Math.sin(a)*14;
        ctx.fillStyle=i%2?"#b94f6b":"#e9b65f";ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();
        ctx.fillStyle="#75825c";ctx.fillRect(x,y-8,2,5);
      }
      [[429,248],[530,247],[453,302],[508,306]].forEach(([x,y],i)=>{
        ctx.fillStyle=i%2?palette.pale:"#fff0d1";heartPath(ctx,x,y,6);ctx.fill();
      });
      // 数字 1 形状的蜡烛，而非普通细长蜡烛。
      const flicker=Math.sin(now*.018)*2;
      ctx.save();ctx.shadowColor="rgba(255,196,103,.65)";ctx.shadowBlur=22+flicker;
      ctx.fillStyle="#efba62";
      ctx.beginPath();ctx.moveTo(467,198);ctx.lineTo(467,147);ctx.lineTo(448,158);ctx.lineTo(448,140);ctx.lineTo(476,123);ctx.lineTo(493,123);ctx.lineTo(493,198);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#fff0b1";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(480,137);ctx.lineTo(480,189);ctx.stroke();
      ctx.restore();
      ctx.strokeStyle="#6b4744";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(480,122);ctx.lineTo(480,113);ctx.stroke();
      // 火焰。
      ctx.save();ctx.shadowColor="#ffc26c";ctx.shadowBlur=28;
      ctx.fillStyle="#f5a34f";ctx.beginPath();ctx.moveTo(480,114);ctx.bezierCurveTo(458,99,477,82+flicker,485,70);ctx.bezierCurveTo(486,91,502,101,480,114);ctx.fill();
      ctx.fillStyle="#fff1ae";ctx.beginPath();ctx.moveTo(480,110);ctx.bezierCurveTo(470,100,482,92,483,86);ctx.bezierCurveTo(491,101,489,105,480,110);ctx.fill();ctx.restore();
      // 盘子旁的叉子。
      ctx.strokeStyle="#d6bda9";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(620,321);ctx.lineTo(650,350);ctx.moveTo(615,316);ctx.lineTo(625,328);ctx.moveTo(621,311);ctx.lineTo(630,324);ctx.stroke();
    }

    function frame(now) {
      if(!running)return;
      if(!startTime)startTime=now;
      const bg=resizeFullCanvas(bgCanvas);drawBackground(now,bg.width,bg.height,bg.ctx);
      ctx.clearRect(0,0,960,540);
      // 背后柔和光环。
      const glow=ctx.createRadialGradient(480,250,20,480,250,280);glow.addColorStop(0,"rgba(236,174,150,.12)");glow.addColorStop(1,"rgba(236,174,150,0)");ctx.fillStyle=glow;ctx.fillRect(180,0,600,520);
      particles.forEach((p,i)=>{
        const t=(now-startTime)/1000;
        const a=p.angle+t*p.speed;
        const x=480+Math.cos(a)*p.radius;
        const y=p.y+Math.sin(a*1.7)*20-(wishAt?Math.min(80,(now-wishAt)*.025):0);
        ctx.globalAlpha=.3+(Math.sin(a*3+i)+1)*.22;ctx.fillStyle=p.color;
        if(p.heart){heartPath(ctx,x,y,p.size*1.8);ctx.fill();}
        else{ctx.beginPath();ctx.arc(x,y,p.size,0,Math.PI*2);ctx.fill();}
      });ctx.globalAlpha=1;
      drawSeatedGirl(236,346,0,1,now);drawSeatedGirl(724,346,1,-1,now);
      drawCake(now);
      // 两位女孩的名牌。
      ctx.font="12px sans-serif";ctx.textAlign="center";ctx.fillStyle="#d8bccb";
      ctx.fillText(config.couple.nameA,195,480);ctx.fillText(config.couple.nameB,765,480);
      if(wishAt){
        bursts.forEach(p=>{
          const t=(now-wishAt)/1000;
          const x=p.x+p.vx*t,y=p.y+p.vy*t+50*t*t;
          ctx.globalAlpha=Math.max(0,1-t/3);ctx.fillStyle=p.color;
          if(p.kind){heartPath(ctx,x,y,p.size);ctx.fill();}else{starPath(ctx,x,y,p.size);ctx.fill();}
        });ctx.globalAlpha=1;
      }
      raf=requestAnimationFrame(frame);
    }

    $("#make-wish").addEventListener("click",()=>{
      if(wishAt)return;
      wishAt=performance.now();
      bursts=Array.from({length:100},(_,i)=>({
        x:480+(Math.random()-.5)*130,y:190+Math.random()*120,
        vx:(Math.random()-.5)*250,vy:-40-Math.random()*170,
        size:2+Math.random()*5,color:[palette.rose,palette.gold,palette.pale,palette.lilac][i%4],kind:i%3===0
      }));
      $("#make-wish").hidden=true;
      $(".cake-actions .next-scene").hidden=false;
      setTimeout(()=>{if(running)$("#wish-message").hidden=false;},500);
    });

    return {
      start(){running=true;startTime=0;wishAt=0;bursts=[];seedParticles();$("#wish-message").hidden=true;$("#make-wish").hidden=false;$(".cake-actions .next-scene").hidden=true;cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);},
      stop(){running=false;cancelAnimationFrame(raf);}
    };
  }

  /* 回忆录 */
  let activeMemoryTab = "photos";
  function memoryNote(item) {
    return `<div class="memory-note"><small>${escapeHTML(item.date)}</small><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.caption)}</p><span class="handwritten">Keep this moment forever.</span></div>`;
  }

  function renderMemories() {
    const type = activeMemoryTab === "photos" ? "photo" : activeMemoryTab === "gifs" ? "gif" : "video";
    const items = config.memories.filter(item => item.type === type);
    const container = $("#memory-content");
    $$("video", container).forEach(video => video.pause());
    if (!items.length) {
      container.innerHTML = `<p style="text-align:center;color:var(--muted);padding:70px 0">在 config.js 的 memories 中添加这一类素材，就会出现在这里。</p>`;
      return;
    }
    if (type === "photo") {
      container.innerHTML = `<div class="photo-grid">${items.map((item,index)=>`
        <figure class="polaroid" data-photo-index="${index}" tabindex="0" role="button" aria-label="放大查看${escapeHTML(item.title)}">
          <img src="${escapeHTML(item.src)}" alt="${escapeHTML(item.title)}">
          <figcaption class="polaroid-info"><small>${escapeHTML(item.date)}</small><strong>${escapeHTML(item.title)}</strong><p>${escapeHTML(item.caption)}</p></figcaption>
        </figure>`).join("")}</div>`;
      $$(".polaroid",container).forEach(card=>{
        const open=()=>openLightbox(items[Number(card.dataset.photoIndex)]);
        card.addEventListener("click",open);
        card.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();open();}});
      });
    } else {
      container.innerHTML = items.map(item=>`
        <div class="single-memory">
          <div class="media-frame">
            ${type === "gif" ? `<img src="${escapeHTML(item.src)}" alt="${escapeHTML(item.title)}">` : `<video controls playsinline preload="metadata" poster="${escapeHTML(item.poster || "")}"><source src="${escapeHTML(item.src)}" type="video/mp4">你的浏览器不支持视频播放。</video>`}
            <span class="media-badge">${type === "gif" ? "ANIMATED GIF" : "OUR LITTLE FILM"}</span>
          </div>${memoryNote(item)}
        </div>`).join("");
    }
    $$("img",container).forEach(img=>img.addEventListener("error",()=>toast(`找不到素材：${img.getAttribute("src")}`)));
    $$("video source",container).forEach(source=>source.addEventListener("error",()=>toast(`找不到视频：${source.getAttribute("src")}`)));
  }

  function openLightbox(item) {
    $("#lightbox-content").innerHTML=`<img src="${escapeHTML(item.src)}" alt="${escapeHTML(item.title)}">`;
    $("#lightbox-caption").textContent=`${item.date} · ${item.title}`;
    $("#memory-lightbox").hidden=false;
  }

  $$("[data-memory-tab]").forEach(button=>button.addEventListener("click",()=>{
    activeMemoryTab=button.dataset.memoryTab;
    $$("[data-memory-tab]").forEach(item=>{const active=item===button;item.classList.toggle("active",active);item.setAttribute("aria-selected",active);});
    renderMemories();
  }));
  $("#lightbox-close").addEventListener("click",()=>$("#memory-lightbox").hidden=true);
  $("#memory-lightbox").addEventListener("click",event=>{if(event.target===$("#memory-lightbox"))$("#memory-lightbox").hidden=true;});

  /* 烟花、字幕和随后绽放的花束 */
  function createFireworks() {
    const canvas=$("#fireworks-canvas");
    const bouquetCanvas=$("#bouquet-canvas");
    const bctx=bouquetCanvas.getContext("2d");
    let raf=0,running=false,startTime=0,lastTime=0,lastLaunch=0,launchCount=0;
    let rockets=[],particles=[],stars=[],messageShown=false,flowersShown=false,bouquetAt=0;
    let width=0,height=0;
    const colors=["#f5a9bd","#f7cf79","#bda6ee","#82cdd1","#f48c9f","#fff0c2"];

    function resetStars(){
      stars=Array.from({length:100},()=>({x:Math.random()*width,y:Math.random()*height*.8,size:.4+Math.random()*1.3,phase:Math.random()*6.28}));
    }

    function launch(targetX,targetY){
      const x=targetX??width*(.15+Math.random()*.7);
      const y=targetY??height*(.14+Math.random()*.36);
      rockets.push({x:width*(.25+Math.random()*.5),y:height+10,targetX:x,targetY:y,speed:420+Math.random()*140,color:colors[launchCount%colors.length],trail:[],kind:launchCount%5});
      launchCount++;
    }

    function explode(rocket){
      const count=rocket.kind===2?85:rocket.kind===3?65:105;
      for(let i=0;i<count;i++){
        let angle,speed;
        if(rocket.kind===2){
          // 心形烟花参数曲线。
          const t=i/count*Math.PI*2;
          const hx=16*Math.pow(Math.sin(t),3),hy=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));
          angle=Math.atan2(hy,hx);speed=(Math.hypot(hx,hy)/17)*(90+Math.random()*35);
        }else if(rocket.kind===3){angle=(i%2?0:Math.PI)+((i%13)-6)*.035;speed=65+(i%13)*9;}
        else{angle=i/count*Math.PI*2+Math.random()*.05;speed=(rocket.kind===1?45:75)+Math.random()*(rocket.kind===1?125:95);}
        particles.push({x:rocket.targetX,y:rocket.targetY,px:rocket.targetX,py:rocket.targetY,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1,decay:.3+Math.random()*.32,color:rocket.kind===4?colors[i%colors.length]:rocket.color,gravity:rocket.kind===1?45:30,size:1.2+Math.random()*1.5});
      }
    }

    function drawSky(now,bctx){
      const gradient=bctx.createLinearGradient(0,0,0,height);gradient.addColorStop(0,"#100d29");gradient.addColorStop(.6,"#211836");gradient.addColorStop(1,"#34233f");bctx.fillStyle=gradient;bctx.fillRect(0,0,width,height);
      stars.forEach((s,i)=>{bctx.globalAlpha=.25+(Math.sin(now*.001+s.phase)+1)*.25;bctx.fillStyle=i%9?"#e7d8e9":"#f7d38d";bctx.beginPath();bctx.arc(s.x,s.y,s.size,0,Math.PI*2);bctx.fill();});bctx.globalAlpha=1;
      // 远处城市剪影和零星窗灯。
      bctx.fillStyle="#121225";
      for(let x=0,i=0;x<width;x+=45,i++){
        const h=35+((i*37)%85);bctx.fillRect(x,height-h,46,h);
        if(i%3===0){bctx.beginPath();bctx.moveTo(x,height-h);bctx.lineTo(x+22,height-h-25);bctx.lineTo(x+44,height-h);bctx.fill();}
        bctx.fillStyle="rgba(239,194,120,.25)";for(let wy=height-h+13;wy<height-8;wy+=18)for(let wx=x+9;wx<x+38;wx+=15)if((wx+wy+i)%3>1)bctx.fillRect(wx,wy,3,5);bctx.fillStyle="#121225";
      }
      bctx.fillStyle="#0b0c1d";bctx.fillRect(0,height-16,width,16);
    }

    function drawFlower(ctx,x,y,size,color,progress,type){
      if(progress<=0)return;
      ctx.save();ctx.translate(x,y);ctx.scale(Math.min(1,progress),Math.min(1,progress));
      if(type===0){
        for(let layer=3;layer>=1;layer--)for(let i=0;i<7;i++){
          const a=i*Math.PI*2/7+layer*.4;ctx.fillStyle=layer===1?"#f7c2c6":color;
          ctx.beginPath();ctx.ellipse(Math.cos(a)*size*.25*layer,Math.sin(a)*size*.22*layer,size*.36,size*.18,a,0,Math.PI*2);ctx.fill();
        }
        ctx.fillStyle="#a94f6c";ctx.beginPath();ctx.arc(0,0,size*.17,0,Math.PI*2);ctx.fill();
      }else if(type===1){
        for(let i=0;i<9;i++){const a=i*Math.PI*2/9;ctx.fillStyle="#fff1dc";ctx.beginPath();ctx.ellipse(Math.cos(a)*size*.48,Math.sin(a)*size*.48,size*.42,size*.16,a,0,Math.PI*2);ctx.fill();}
        ctx.fillStyle="#e5ad55";ctx.beginPath();ctx.arc(0,0,size*.28,0,Math.PI*2);ctx.fill();
      }else{
        ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,size*.45);ctx.bezierCurveTo(-size,-size*.1,-size*.55,-size,0,-size*.38);ctx.bezierCurveTo(size*.55,-size,size,-size*.1,0,size*.45);ctx.fill();
        ctx.strokeStyle="rgba(255,240,220,.4)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,size*.4);ctx.lineTo(0,-size*.35);ctx.stroke();
      }
      ctx.restore();
    }

    function drawBouquet(now){
      bctx.clearRect(0,0,600,480);
      const t=(now-bouquetAt)/1000;
      const flowers=[
        {x:150,y:170,s:29,c:"#dc8298",type:0},{x:218,y:118,s:33,c:"#eaa0ae",type:0},{x:293,y:145,s:35,c:"#c9728e",type:0},
        {x:365,y:103,s:30,c:"#e8a6b3",type:0},{x:431,y:166,s:31,c:"#d87c94",type:0},{x:108,y:235,s:25,c:"#e9b260",type:2},
        {x:188,y:228,s:26,c:"#dca0c3",type:2},{x:264,y:217,s:26,c:"#f2b7ba",type:0},{x:341,y:217,s:27,c:"#f0c174",type:2},
        {x:409,y:237,s:26,c:"#c69fcf",type:2},{x:470,y:224,s:24,c:"#e9b1b9",type:0},{x:238,y:65,s:22,c:"#fff1dc",type:1},
        {x:402,y:55,s:23,c:"#fff1dc",type:1},{x:128,y:109,s:20,c:"#fff1dc",type:1},{x:325,y:61,s:21,c:"#fff1dc",type:1}
      ];
      // 花茎从包装纸中逐渐生长。
      flowers.forEach((f,i)=>{
        const p=Math.max(0,Math.min(1,(t-i*.06)/1.2));
        const startX=300,startY=420,endY=f.y+(1-p)*100;
        bctx.strokeStyle=i%2?"#58765d":"#6d8867";bctx.lineWidth=3;
        bctx.beginPath();bctx.moveTo(startX,startY);bctx.quadraticCurveTo(300+(f.x-300)*.35,300,f.x,endY);bctx.stroke();
        if(p>.3){
          bctx.fillStyle="#718b68";bctx.save();bctx.translate((startX+f.x)/2,(startY+endY)/2);bctx.rotate(f.x<300?-.7:.7);bctx.beginPath();bctx.ellipse(0,0,18,6,0,0,Math.PI*2);bctx.fill();bctx.restore();
        }
        drawFlower(bctx,f.x,f.y,f.s,f.c,Math.max(0,(p-.45)/.55),f.type);
      });
      // 满天星细枝。
      for(let i=0;i<22;i++){
        const a=i*2.4,x=300+Math.cos(a)*((i%5)*35+55),y=190+Math.sin(a)*95-(i%3)*25;
        const p=Math.max(0,Math.min(1,(t-.5-i*.02)/1));
        bctx.strokeStyle="#6d8164";bctx.lineWidth=1;bctx.beginPath();bctx.moveTo(300,398);bctx.lineTo(x,y+70*(1-p));bctx.stroke();
        if(p>0){bctx.fillStyle=i%2?"#f4d8da":"#eee1bd";for(let j=0;j<5;j++){bctx.beginPath();bctx.arc(x+Math.cos(j*1.256)*4,y+70*(1-p)+Math.sin(j*1.256)*4,2.5,0,Math.PI*2);bctx.fill();}}
      }
      // 包装纸与丝带最后出现。
      const wrap=Math.max(0,Math.min(1,(t-.5)/1.2));bctx.globalAlpha=wrap;
      bctx.fillStyle="#e8c9bb";bctx.beginPath();bctx.moveTo(115,270);bctx.lineTo(485,270);bctx.lineTo(350,468);bctx.lineTo(278,468);bctx.closePath();bctx.fill();
      bctx.fillStyle="#f3dfd1";bctx.beginPath();bctx.moveTo(115,270);bctx.lineTo(300,348);bctx.lineTo(278,468);bctx.closePath();bctx.fill();
      bctx.fillStyle="#d7b5aa";bctx.beginPath();bctx.moveTo(485,270);bctx.lineTo(300,348);bctx.lineTo(350,468);bctx.closePath();bctx.fill();
      bctx.strokeStyle="#b76c7f";bctx.lineWidth=9;bctx.beginPath();bctx.moveTo(264,357);bctx.quadraticCurveTo(310,376,357,353);bctx.stroke();
      bctx.fillStyle="#c57d8e";bctx.beginPath();bctx.ellipse(277,359,30,15,.4,0,Math.PI*2);bctx.ellipse(337,359,30,15,-.4,0,Math.PI*2);bctx.fill();
      bctx.beginPath();bctx.moveTo(303,366);bctx.lineTo(270,431);bctx.lineTo(309,402);bctx.lineTo(329,439);bctx.lineTo(321,367);bctx.fill();
      bctx.globalAlpha=1;
      if(t>1.5){bctx.fillStyle="rgba(255,239,205,.7)";bctx.font="12px Georgia";bctx.textAlign="center";bctx.fillText("FOR YOU · OUR FIRST YEAR",300,465);}
    }

    function frame(now){
      if(!running)return;
      const dimensions=resizeFullCanvas(canvas);width=dimensions.width;height=dimensions.height;const ctx=dimensions.ctx;
      if(!stars.length)resetStars();
      const elapsed=now-startTime,dt=Math.min(.035,(now-(lastTime||now))/1000);lastTime=now;
      drawSky(now,ctx);
      if(elapsed>700&&elapsed<7900&&now-lastLaunch>520){launch();lastLaunch=now;}
      if(elapsed>8100&&!messageShown){messageShown=true;$("#fireworks-intro").hidden=true;$("#sky-message").hidden=false;}
      if(elapsed>11300&&!flowersShown){flowersShown=true;bouquetAt=now;$("#sky-message").hidden=true;$("#bouquet-wrap").hidden=false;$("#to-letter").hidden=false;}
      // 火箭上升。
      rockets.forEach(rocket=>{
        const dx=rocket.targetX-rocket.x,dy=rocket.targetY-rocket.y,d=Math.hypot(dx,dy),step=rocket.speed*dt;
        rocket.trail.push({x:rocket.x,y:rocket.y});if(rocket.trail.length>8)rocket.trail.shift();
        if(d<step+12){rocket.dead=true;explode(rocket);}else{rocket.x+=dx/d*step;rocket.y+=dy/d*step;}
        ctx.strokeStyle=rocket.color;ctx.lineWidth=2;ctx.globalAlpha=.6;ctx.beginPath();rocket.trail.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.globalAlpha=1;
        ctx.fillStyle="#fff2cf";ctx.beginPath();ctx.arc(rocket.x,rocket.y,2,0,Math.PI*2);ctx.fill();
      });rockets=rockets.filter(r=>!r.dead);
      // 爆裂粒子与拖尾。
      ctx.save();ctx.globalCompositeOperation="lighter";
      particles.forEach(p=>{
        p.px=p.x;p.py=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.gravity*dt;p.vx*=.992;p.life-=p.decay*dt;
        ctx.globalAlpha=Math.max(0,p.life);ctx.strokeStyle=p.color;ctx.lineWidth=p.size;ctx.beginPath();ctx.moveTo(p.px,p.py);ctx.lineTo(p.x,p.y);ctx.stroke();
      });ctx.restore();ctx.globalAlpha=1;particles=particles.filter(p=>p.life>0);
      if(flowersShown)drawBouquet(now);
      raf=requestAnimationFrame(frame);
    }

    canvas.addEventListener("pointerdown",event=>{
      if(!running)return;
      const bounds=canvas.getBoundingClientRect();
      launch((event.clientX-bounds.left)*width/bounds.width,(event.clientY-bounds.top)*height/bounds.height);
    });
    $("#fireworks-replay").addEventListener("click",()=>start());

    function start(){
      running=true;startTime=performance.now();lastTime=0;lastLaunch=0;launchCount=0;rockets=[];particles=[];stars=[];messageShown=false;flowersShown=false;bouquetAt=0;
      $("#fireworks-intro").hidden=false;$("#sky-message").hidden=true;$("#bouquet-wrap").hidden=true;$("#to-letter").hidden=true;
      cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
    }
    return{start,stop(){running=false;cancelAnimationFrame(raf);}};
  }

  /* 场景切换：小屋保留原画布，其余章节使用红紫粒子引擎。 */
  const introAmbient=ParticleEffects.createIntro();
  const memoriesAmbient=ParticleEffects.createAmbient($("#memories-canvas"),"memories");
  const letterAmbient=ParticleEffects.createAmbient($("#letter-canvas"),"letter");
  const room=createRoom();
  const cake=ParticleEffects.createCake();
  const fireworks=ParticleEffects.createFireworks();

  function stopEngine(index) {
    [introAmbient,room,cake,memoriesAmbient,fireworks,letterAmbient][index]?.stop();
  }

  function startEngine(index) {
    if(index===0)introAmbient.start();
    if(index===1)room.start();
    if(index===2)cake.start();
    if(index===3){memoriesAmbient.start();renderMemories();}
    if(index===4)fireworks.start();
    if(index===5){letterAmbient.start();resetLetter();}
  }

  function navigate(index) {
    index=Number(index);
    if(index<0||index>=scenes.length)return;
    stopEngine(currentScene);
    $$("video",scenes[currentScene]).forEach(video=>video.pause());
    scenes[currentScene].hidden=true;
    scenes[currentScene].classList.remove("active");
    currentScene=index;
    const next=scenes[index];
    next.hidden=false;
    next.scrollTop=0;
    requestAnimationFrame(()=>next.classList.add("active"));
    document.body.classList.toggle("dark-ui",index!==1);
    navButtons.forEach((button,i)=>button.classList.toggle("active",i===index));
    $("#journey-progress").style.width=`${index/(scenes.length-1)*100}%`;
    closeChapters();
    startEngine(index);
  }

  function closeChapters(){
    $("#chapter-panel").hidden=true;
    $("#chapter-toggle").setAttribute("aria-expanded","false");
  }

  $$('[data-go]').forEach(button=>button.addEventListener("click",()=>navigate(button.dataset.go)));
  $("#chapter-toggle").addEventListener("click",event=>{
    event.stopPropagation();const panel=$("#chapter-panel");panel.hidden=!panel.hidden;
    $("#chapter-toggle").setAttribute("aria-expanded",String(!panel.hidden));
  });
  $("#chapter-close").addEventListener("click",closeChapters);
  document.addEventListener("pointerdown",event=>{if(!$("#chapter-panel").contains(event.target)&&!$("#chapter-toggle").contains(event.target))closeChapters();});
  document.addEventListener("keydown",event=>{if(event.key==="Escape"){closeChapters();$("#memory-lightbox").hidden=true;}});
  $("#music-toggle").addEventListener("click",()=>toggleMusic());
  $("#start-journey").addEventListener("click",()=>{toggleMusic(true);navigate(1);});

  function resetLetter(){
    const envelope=$("#open-letter");envelope.classList.remove("opened");envelope.hidden=false;
    $("#letter-paper").hidden=true;$("#final-actions").hidden=true;
  }

  $("#open-letter").addEventListener("click",()=>{
    const envelope=$("#open-letter");envelope.classList.add("opened");
    setTimeout(()=>{envelope.hidden=true;$("#letter-paper").hidden=false;$("#final-actions").hidden=false;},800);
  });
  $("#close-letter").addEventListener("click",resetLetter);

  // 页面切到后台时暂停音乐，回来后仅在用户原本开启音乐时恢复。
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)bgm.pause();
    else if(musicWanted)bgm.play().catch(()=>{});
  });
  window.addEventListener("resize",()=>{
    if(currentScene===4)fireworks.start();
  });

  applyConfig();
  introAmbient.start();
})();

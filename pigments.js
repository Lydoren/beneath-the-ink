// 教学情境中的附加图层。三种图层共用原稿坐标，显隐与修复均不改动底图。
window.pigments = function pigments(image) {
  const sheet = () => {
    if (typeof document === 'undefined') return new OffscreenCanvas(1672, 941);
    const c = document.createElement('canvas');
    c.width = 1672;
    c.height = 941;
    return c;
  };
  const infrared = sheet(), uv = sheet(), damage = sheet();
  const ink = infrared.getContext('2d'), glow = uv.getContext('2d'), chip = damage.getContext('2d');

  // 每次打开画卷都能重现同一组笔触、纤维与缺口。
  let seed = 67181;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  ink.lineCap = ink.lineJoin = 'round';
  ink.strokeStyle = '#100f0d';
  function sketch(path, width = 1.3, opacity = .76) {
    const p = new Path2D(path);
    ink.save();
    ink.globalAlpha = opacity;
    ink.lineWidth = width;
    ink.stroke(p);
    ink.translate(random() * 1.4 - .7, random() * 1.6 - .8);
    ink.lineWidth *= 1.85;
    ink.globalAlpha *= .29;
    ink.stroke(p);
    ink.restore();
  }

  // 湖上第二艘舟的含碳初稿。右端为空篷口，未画人物。
  sketch('M471 622 Q493 628 518 628 Q562 629 585 623 L578 630 Q575 633 570 633 Q530 638 484 632 Q478 631 471 622', 2);
  sketch('M481 629 C504 632 551 635 579 627 M490 624 L503 625 M553 625 L575 623', 1.15, .68);
  sketch('M500 627 C501 616 504 607 511 606 Q530 603 546 606 C553 607 555 619 555 627', 1.85);
  sketch('M535 627 C536 608 544 602 549 609 Q554 615 553 626 M539 627 Q540 603 550 613');
  sketch('M508 627 C508 616 511 608 517 606 M520 627 Q521 607 529 605 M525 627 Q526 609 534 606', 1, .63);
  sketch('M505 613 Q514 610 537 611 M503 620 C511 618 526 619 534 619 M548 610 L542 625 M551 615 L546 626', .86, .55);
  sketch('M500 620 L498 628 M477 622 L477 625 M562 621 L562 627 M557 614 L585 636 M577 631 L587 637', 1.3);
  sketch('M461 634 Q485 634 501 637 M534 639 L573 636 M509 640 L530 640 M483 639 L490 639', 1, .35);

  // 亭顶的试笔偏左上，保留两道起翘的檐口和几根未完成的柱线。
  sketch('M1165 404 C1188 432 1253 391 1277 366 Q1290 380 1312 390 Q1355 412 1373 397', 2.35);
  sketch('M1162 399 Q1173 426 1193 428 Q1261 437 1302 410 Q1335 430 1362 415 L1377 392', 2.5);
  sketch('M1168 414 Q1188 446 1280 426 L1300 418 Q1332 433 1360 418', 1.5);
  sketch('M1276 367 Q1262 394 1195 428 M1278 368 Q1278 393 1253 428 M1278 369 Q1287 400 1302 411 M1279 368 Q1315 407 1341 419', 1.45, .8);
  sketch('M1268 366 L1285 365 M1276 364 C1262 349 1289 350 1278 364 M1276 353 L1276 347', 1.6);
  sketch('M1205 437 L1205 479 M1211 436 L1210 467 M1282 427 L1282 475 M1287 425 L1287 462 M1339 426 L1338 449', 2.1);
  sketch('M1199 442 L1284 433 L1345 432 M1218 446 L1262 441', 1.45, .55);
  ink.globalCompositeOperation = 'destination-out';
  for (const [x, y, w, h, n] of [[460,604,127,38,540], [1160,346,218,135,2100]]) {
    for (let i = 0; i < n; i++) {
      ink.globalAlpha = .15 + random() * .7;
      ink.fillRect(x + random() * w, y + random() * h, random() * 3, .5 + random());
    }
  }
  ink.globalCompositeOperation = 'source-over';
  ink.globalAlpha = 1;

  // 不规则边缘，用于材料差异和点状缺损。
  function flake(x, y, rx, ry) {
    const p = new Path2D();
    for (let i = 0; i < 27; i++) {
      const a = 2 * Math.PI * i / 27, r = .74 + random() * .39;
      p.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r);
    }
    p.closePath();
    return p;
  }

  function fluorescence(x, y, rx, ry, intensity) {
    const p = flake(x, y, rx, ry);
    glow.save();
    glow.globalAlpha = intensity;
    glow.fillStyle = '#6ee7d0';
    glow.shadowColor = '#3cffe4';
    glow.shadowBlur = 7;
    glow.fill(p);
    glow.shadowBlur = 0;
    for (let i = 0; i < 115; i++) {
      const a = random() * Math.PI * 2, r = Math.sqrt(random()) * 1.27;
      glow.fillStyle = random() > .25 ? '#d1ffe8' : '#185e72';
      glow.globalAlpha = random() * intensity;
      glow.fillRect(x + rx * r * Math.cos(a), y + ry * r * Math.sin(a), 1 + random() * 2, 1 + random() * 2);
    }
    glow.restore();
  }
  // 只标示荧光差异，不能凭亮斑确定材料或修补年代。
  fluorescence(1377, 518, 8, 22, .56);
  fluorescence(1364, 535, 17, 9, .52);
  fluorescence(1390, 534, 7, 6, .45);
  fluorescence(841, 786, 10, 5, .4);
  fluorescence(832, 795, 6, 8, .44);
  fluorescence(845, 780, 4, 3, .5);

  // 石桥右边的山石。先绘缺损轮廓，再只在其内部铺设底绢纤维。
  const fissure = new Path2D('M1183 723 L1178 750 1174 756 1175 763 1169 774 1170 785 1178 800 1177 808 1181 815 1170 829 1169 838 1164 844 1162 855 1164 845 1173 836 1174 829 1185 815 1181 805 1182 800 1173 783 1173 776 1179 763 1177 757 1181 752Z');
  chip.fillStyle = '#ddb171';
  chip.fill(fissure);
  chip.strokeStyle = '#985d2e';
  chip.lineWidth = .9;
  chip.stroke(fissure);
  chip.fillStyle = '#f2d7aa';
  chip.fill(new Path2D('M1170 774 L1172 786 1180 802 1176 791 1172 783Z M1173 829 L1183 814 1177 824Z'));
  for (const [x,y,rx,ry] of [[1209,780,10,8],[1212,829,8,9],[1124,877,9,7]]) {
    const p = flake(x,y,rx,ry);
    chip.strokeStyle = '#956e49';
    chip.lineWidth = 1.6;
    chip.stroke(p);
    chip.fillStyle = '#f4deaf';
    chip.fill(p);
    chip.fill(flake(x - rx, y + 4, 2.7, 1.6));
  }
  chip.globalCompositeOperation = 'source-atop';
  for (let x = 1105; x < 1240; x += 1.6) {
    chip.fillStyle = random() > .5 ? '#ab7e453a' : '#fff6de45';
    chip.fillRect(x, 718, .75, 174);
  }
  for (let y = 718; y < 892; y += 1.95) {
    chip.fillStyle = random() > .5 ? '#6d542827' : '#fff9e33a';
    chip.fillRect(1105, y, 135, .9);
  }
  chip.globalCompositeOperation = 'source-over';
  return { infrared, uv, damage };
};

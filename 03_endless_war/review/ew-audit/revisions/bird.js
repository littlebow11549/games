// 900 x 450 coordinates. Composite the AI-painted bird layer onto the actual
// production plate. Only seams within the outlined plume zone can blend.
export function birdProof(base, layer) {
  const stage=document.createElement('canvas');
  stage.width=base.naturalWidth;stage.height=base.naturalHeight;
  const canvas=document.createElement('canvas');
  canvas.width=stage.width;canvas.height=stage.height;
  const ink=stage.getContext('2d');
  ink.save();ink.scale(stage.width/900,stage.height/450);
  ink.filter='blur(2px)';
  ink.fill(new Path2D('M 4 51 L 76 89 L 69 67 L 169 119 L 133 97 L 209 123 L 176 104 L 260 137 L 307 175 Q 391 206 428 189 L 409 152 L 367 166 L 333 133 L 315 82 L 373 95 L 440 69 L 509 107 L 525 140 L 477 151 L 463 155 L 482 190 Q 559 208 609 163 L 686 114 L 664 136 L 739 91 L 724 115 L 820 64 L 812 96 L 896 54 L 865 127 L 897 119 L 865 166 L 885 162 L 815 233 L 757 238 L 784 261 L 740 256 L 759 281 L 683 271 L 711 298 L 618 286 L 625 306 L 543 300 L 529 320 L 485 355 L 443 347 L 396 359 L 363 349 L 374 316 L 347 299 L 270 305 L 284 288 L 194 302 L 210 274 L 136 281 L 149 259 L 109 263 L 118 237 L 52 223 L 15 164 L 33 166 L 1 103 L 31 117 Z'));
  ink.restore();ink.globalCompositeOperation='source-in';
  ink.drawImage(layer,0,0,stage.width,stage.height);
  const out=canvas.getContext('2d');out.drawImage(base,0,0);out.drawImage(stage,0,0);
  return canvas;
}

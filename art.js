'use strict';
// Art anchors. When the artwork is redrawn, update the pixel positions here.
// The shaders (rig.js, cat.js) and the touch zones (app.js) all read from this table.
const ART={
  // assets/mian.webp and assets/smile.webp: 1024 x 1536, pixel-aligned expression layers.
  human:{
    size:[1024,1536],
    eyeL:[420,446],eyeR:[624,416],  // iris centres
    eyeSplit:516,                    // x that separates the left and right eye
    mouth:[541,569],                 // centre of the closed lips
    bell:[557,765],                  // cat bell on the choker, also its touch zone
    bellGlow:[549,741],              // highlight on the bell
    bowCharm:[817,414],              // crescent charm hanging from the bow
    frontLock:[452,330],             // front lock of the bangs
    neck:[530,645]                   // pivot for head turns
  },
  // assets/kitty.webp, purr.webp, catch.webp and nap.webp: 1254 x 1254.
  cat:{
    size:1254,
    eyeL:[582,479],eyeR:[860,471],
    eyeSplit:720,
    mouth:[725,570],mouthOpen:[725,591],
    bell:[731,788],
    bow:[1007,415],                  // bow ribbon beside the ear
    swatPaw:[326,567],               // raised paw in catch.webp
    pawL:[619,1207],pawR:[801,1207], // planted front paws
    tailBase:[295,1152],
    neck:[717,683],
    // assets/nap.webp (curled up): body, tail tip and head for the sleeping breath
    napBody:[451,745],napTailTip:[790,483],napHead:[840,805]
  }
};
// A GLSL vec2 literal from a pixel pair.
const glslVec=([x,y])=>'vec2('+x.toFixed(1)+','+y.toFixed(1)+')';
// Convert a texture pixel into a fraction of the element box that holds each rig.
// Human: #portrait adds 96 px of headroom above the art, so the model box maps 1:1 to the texture.
const humanSpot=([x,y])=>[x/ART.human.size[0],y/ART.human.size[1]];
// Cat: the vertex shader centres the texture at 627 px with a scale of 777.48 px per clip unit,
// and #catCanvas overhangs #kitten by 12% on every side.
const catSpot=([x,y])=>[((x-627)/777.48+1)/2*1.24-.12,((y-627)/777.48+1)/2*1.24-.12];

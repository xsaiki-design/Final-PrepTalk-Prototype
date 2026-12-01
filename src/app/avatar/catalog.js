// Avatar catalogue: colours, wardrobe and faces. Each option is [id, name, xp to unlock].
// The app stores the index of each choice; avatar3d.js and face2d.js draw by id.

export const HEADS = [
  ['tomato', 'Tomato', '#E8322B'], ['tangerine', 'Tangerine', '#F38634'], ['sunflower', 'Sunflower', '#F4C02E'], ['lime', 'Lime', '#8FC93A'],
  ['mint', 'Mint', '#4FC6A2'], ['sky', 'Sky', '#4FA3E3'], ['grape', 'Grape', '#7F55C4'], ['magenta', 'Magenta', '#D84498'],
  ['porcelain', 'Porcelain', '#F6DAC6'], ['peach', 'Peach', '#EDBE9B'], ['honey', 'Honey', '#D69D74'], ['caramel', 'Caramel', '#B57950'],
  ['cocoa', 'Cocoa', '#87583B'], ['espresso', 'Espresso', '#5A3A28'],
];
export const BOLD_HEADS = 8; // the first 8 are bold colours, the rest natural tones
export const CLOTH = [
  ['cream', 'Cream', '#FFEDD2'], ['navy', 'Navy', '#1F2B4A'], ['forest', 'Forest', '#1F3D33'], ['denim', 'Denim', '#5B7EA6'],
  ['mustard', 'Mustard', '#D7A33C'], ['brick', 'Brick', '#B0503A'], ['lavender', 'Lavender', '#9D8CC9'], ['charcoal', 'Charcoal', '#36383D'],
];
export const HAIRC = [
  ['ink', 'Ink', '#2A211E'], ['chestnut', 'Chestnut', '#5B3A26'], ['auburn', 'Auburn', '#A9562F'],
  ['blonde', 'Blonde', '#E2B24E'], ['silver', 'Silver', '#DAD4CA'], ['pink', 'Pink', '#F08FB4'],
];

export const OPTS = {
  eyes: [['bead', 'Bead', 0], ['shiny', 'Shiny', 0], ['happy', 'Happy', 0], ['dot', 'Dot', 0], ['wink', 'Wink', 0],
    ['sleepy', 'Sleepy', 0], ['fierce', 'Fierce', 0], ['spiral', 'Spiral', 0], ['heart', 'Heart', 400], ['star', 'Star', 600],
    ['content', 'Content', 0], ['squeeze', 'Squeeze', 0], ['wide', 'Wide', 0], ['side', 'Side-eye', 0], ['lashes', 'Lashes', 0],
    ['xx', 'Knocked out', 0], ['teary', 'Teary', 200], ['sparkly', 'Sparkly', 500]],
  mouth: [['smile', 'Smile', 0], ['grin', 'Big grin', 0], ['teeth', 'Toothy', 0], ['beam', 'Beaming', 0], ['o', 'Oh!', 0],
    ['cat', 'Cat', 0], ['smirk', 'Smirk', 0], ['tongue', 'Cheeky', 0], ['wobble', 'Wobbly', 0], ['flat', 'Flat', 0],
    ['tooth', 'Buck tooth', 0], ['fang', 'Fang', 0], ['tiny', 'Tiny', 0], ['frown', 'Frown', 0], ['zigzag', 'Zigzag', 0],
    ['blep', 'Blep', 0], ['kiss', 'Kiss', 250], ['shout', 'Shout', 0]],
  marks: [['none', 'None', 0], ['bandage', 'Plaster', 0], ['lines', 'Blush lines', 0], ['beauty', 'Beauty spot', 0],
    ['sweat', 'Sweat drop', 0], ['heart', 'Heart', 0], ['star', 'Star sticker', 200], ['sparkle', 'Sparkles', 350]],
  brows: [['none', 'None', 0], ['soft', 'Soft', 0], ['raised', 'Raised', 0], ['angry', 'Angry', 0], ['worried', 'Worried', 0], ['bold', 'Bold', 0]],
  cheeks: [['blush', 'Blush', 0], ['freckles', 'Freckles', 0], ['both', 'Both', 0], ['none', 'None', 0]],
  hat: [['none', 'None', 0], ['beanie', 'Beanie', 0], ['beret', 'Beret', 0], ['bucket', 'Bucket hat', 0], ['cap', 'Cap', 250],
    ['party', 'Party hat', 500], ['santa', 'Santa hat', 300], ['tophat', 'Top hat', 350], ['phones', 'Headphones', 800],
    ['wizard', 'Wizard hat', 450], ['crown', 'Crown', 1000],
    ['cowboy', 'Cowboy hat', 0], ['propeller', 'Propeller cap', 0], ['bunny', 'Bunny ears', 0], ['hardhat', 'Hard hat', 0],
    ['flowers', 'Flower crown', 0], ['chef', 'Chef hat', 150], ['grad', 'Grad cap', 250], ['pirate', 'Pirate hat', 350], ['viking', 'Viking helmet', 600]],
  hair: [['none', 'None', 0], ['tuft', 'Tuft', 0], ['swoop', 'Swoop', 0], ['puff', 'Curly puff', 300]],
  beard: [['none', 'None', 0], ['moustache', 'Moustache', 0], ['handlebar', 'Handlebar', 0], ['goatee', 'Goatee', 0],
    ['full', 'Full beard', 0], ['stubble', 'Stubble', 0], ['santa', 'Santa beard', 300]],
  glasses: [['none', 'None', 0], ['round', 'Round', 100], ['shades', 'Shades', 250], ['square', 'Square', 0], ['heart', 'Heart', 0],
    ['3d', '3D glasses', 0], ['aviator', 'Aviators', 200], ['star', 'Star', 300], ['monocle', 'Monocle', 500]],
  mask: [['none', 'None', 0], ['ski', 'Ski mask', 0], ['surgical', 'Face mask', 0], ['bandana', 'Bandana', 0], ['domino', 'Hero mask', 300]],
  makeup: [['none', 'None', 0], ['lipstick', 'Lipstick', 0], ['gloss', 'Pink gloss', 0], ['shadow', 'Eyeshadow', 0], ['liner', 'Winged liner', 0],
    ['paint', 'Face paint', 0], ['glitter', 'Glitter', 200]],
  outfit: [['tee', 'T-shirt', 0], ['long', 'Long sleeve', 0], ['hoodie', 'Hoodie', 450], ['santa', 'Santa suit', 400],
    ['blazer', 'Blazer', 650], ['wizard', 'Wizard robe', 450],
    ['sweater', 'Turtleneck', 0], ['overalls', 'Overalls', 0], ['raincoat', 'Raincoat', 200], ['tracksuit', 'Tracksuit', 300], ['cape', 'Hero cape', 700]],
};

// Ready-made faces: a quick start, PEAK-style. Values are option ids.
export const PRESETS = [
  ['Classic', { eyes: 'bead', brows: 'soft', mouth: 'smile', cheeks: 'blush' }],
  ['Toothy', { eyes: 'shiny', brows: 'raised', mouth: 'teeth', cheeks: 'freckles' }],
  ['Cheeky', { eyes: 'wink', brows: 'none', mouth: 'tongue', cheeks: 'blush' }],
  ['Determined', { eyes: 'fierce', brows: 'angry', mouth: 'flat', cheeks: 'none' }],
  ['Sleepy', { eyes: 'sleepy', brows: 'none', mouth: 'cat', cheeks: 'blush' }],
  ['Nervous', { eyes: 'dot', brows: 'worried', mouth: 'wobble', cheeks: 'both' }],
  ['Dizzy', { eyes: 'spiral', brows: 'worried', mouth: 'o', cheeks: 'none' }],
  ['Smug', { eyes: 'happy', brows: 'bold', mouth: 'smirk', cheeks: 'freckles' }],
  ['Content', { eyes: 'content', brows: 'soft', mouth: 'smile', cheeks: 'blush', marks: 'none' }],
  ['Goofy', { eyes: 'wide', brows: 'raised', mouth: 'tooth', cheeks: 'freckles', marks: 'none' }],
  ['Tough', { eyes: 'fierce', brows: 'bold', mouth: 'fang', cheeks: 'none', marks: 'bandage' }],
  ['Flustered', { eyes: 'squeeze', brows: 'worried', mouth: 'zigzag', cheeks: 'blush', marks: 'lines' }],
  ['Shy', { eyes: 'side', brows: 'worried', mouth: 'tiny', cheeks: 'blush', marks: 'lines' }],
  ['Charming', { eyes: 'lashes', brows: 'soft', mouth: 'smirk', cheeks: 'blush', marks: 'beauty' }],
  ['Knocked out', { eyes: 'xx', brows: 'none', mouth: 'blep', cheeks: 'none', marks: 'sweat' }],
  ['Teary', { eyes: 'teary', brows: 'worried', mouth: 'frown', cheeks: 'blush', marks: 'none' }],
  ['Starstruck', { eyes: 'sparkly', brows: 'raised', mouth: 'shout', cheeks: 'blush', marks: 'sparkle' }],
  ['Lovestruck', { eyes: 'heart', brows: 'soft', mouth: 'kiss', cheeks: 'blush', marks: 'heart' }],
];

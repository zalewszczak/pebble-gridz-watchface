// presets-lookups.js -- every hand-curated, largely-static lookup table
var platform = require('./platform');
var FONT_LOOKUP = [
  { id: 0 , grid: false, mono: false, label: 'Gothic'             , height: 14, preview: 'font-family: Arial, sans-serif;'                                                                         , small: true , google: null                   , sizePx: 14, sizeCategory: 'XS', approx: true, categories: ['pebbleos', 'modern']                                      , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'FONT_KEY_GOTHIC_14'               , fileName: null                                       },
  { id: 1 , grid: false, mono: false, label: 'Gothic'             , height: 18, preview: 'font-family: Arial, sans-serif; font-weight: 700;'                                                       , small: true , google: null                   , sizePx: 14, sizeCategory: 'S' , approx: true, categories: ['pebbleos', 'modern', 'bold']                              , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'FONT_KEY_GOTHIC_14_BOLD'          , fileName: null                                       },
  { id: 2 , grid: false, mono: false, label: 'Gothic'             , height: 24, preview: 'font-family: Arial, sans-serif; font-weight: 700;'                                                       , small: true , google: null                   , sizePx: 17, sizeCategory: 'S' , approx: true, categories: ['pebbleos', 'modern', 'bold']                              , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'FONT_KEY_GOTHIC_18_BOLD'          , fileName: null                                       },
  { id: 3 , grid: true , mono: false, label: 'Gothic'             , height: 32, preview: 'font-family: Arial, sans-serif; font-weight: 700;'                                                       , small: true , google: null                   , sizePx: 24, sizeCategory: 'M' , approx: true, categories: ['pebbleos', 'modern', 'bold']                              , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'FONT_KEY_GOTHIC_24_BOLD'          , fileName: null                                       },
  { id: 4 , grid: true , mono: false, label: 'Gothic'             , height: 36, preview: 'font-family: Arial, sans-serif; font-weight: 700;'                                                       , small: true , google: null                   , sizePx: 28, sizeCategory: 'M' , approx: true, categories: ['pebbleos', 'modern', 'bold']                              , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'FONT_KEY_GOTHIC_28_BOLD'          , fileName: null                                       },
  { id: 5 , grid: true , mono: false, label: 'Leco'               , height: 28, preview: 'font-family: \'LECO 1976-Regular\', Arial; font-weight: 300;'                                            , small: false, sizePx: 28, sizeCategory: 'M' , categories: ['pebbleos', 'digital', 'thin']                             , sidesAllowed: '2' , sidesWithSeconds: '2' , romanOk: true , resourceName: 'FONT_KEY_LECO_28_LIGHT_NUMBERS'   , fileName: null                                      , webfontFamily: 'LECO 1976-Regular', webfontUrl: 'https://static.wfonts.com/download/data/2016/05/28/leco-1976/LECO 1976-Regular.woff'   , webfontFormat: 'woff', mainClock: true  },
  { id: 6 , grid: true , mono: false, label: 'Leco'               , height: 32, preview: 'font-family: \'LECO 1976-Regular\', Arial, sans-serif;'                                                  , small: false, sizePx: 32, sizeCategory: 'M' , categories: ['pebbleos', 'digital', 'bold']                             , sidesAllowed: 2   , sidesWithSeconds: '2' , romanOk: true , resourceName: 'FONT_KEY_LECO_32_BOLD_NUMBERS'    , fileName: null                                      , webfontFamily: 'LECO 1976-Regular', webfontUrl: 'https://static.wfonts.com/download/data/2016/05/28/leco-1976/LECO 1976-Regular.woff'   , webfontFormat: 'woff', mainClock: true  },
  { id: 7 , grid: true , mono: false, label: 'Leco'               , height: 36, preview: 'font-family: \'LECO 1976-Regular\', Arial, sans-serif; font-weight: 700;'                                , small: false, sizePx: 36, sizeCategory: 'L' , categories: ['pebbleos', 'digital', 'bold']                             , sidesAllowed: 2   , sidesWithSeconds: '1' , romanOk: true , resourceName: 'FONT_KEY_LECO_36_BOLD_NUMBERS'    , fileName: null                                      , webfontFamily: 'LECO 1976-Regular', webfontUrl: 'https://static.wfonts.com/download/data/2016/05/28/leco-1976/LECO 1976-Regular.woff'   , webfontFormat: 'woff', mainClock: true  },
  { id: 8 , grid: true , mono: false, label: 'Leco'               , height: 42, preview: 'font-family: \'LECO 1976-Regular\', Arial, sans-serif; font-weight: 700;'                                , small: false, sizePx: 42, sizeCategory: 'L' , categories: ['pebbleos', 'digital', 'bold']                             , sidesAllowed: 2   , sidesWithSeconds: '0' , romanOk: true , resourceName: 'FONT_KEY_LECO_42_NUMBERS'         , fileName: null                                      , webfontFamily: 'LECO 1976-Regular', webfontUrl: 'https://static.wfonts.com/download/data/2016/05/28/leco-1976/LECO 1976-Regular.woff'   , webfontFormat: 'woff', mainClock: true  },
  { id: 9 , grid: true , mono: false, label: 'Droid Serif'        , height: 28, preview: 'font-family: \'Droid Serif\', Georgia, serif; font-weight: 700;'                                         , small: true , google: 'Droid Serif'          , sizePx: 28, sizeCategory: 'M' , categories: ['pebbleos', 'serif', 'bold']                               , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'FONT_KEY_DROID_SERIF_28_BOLD'     , fileName: null                                      , weight: 700 },
  { id: 10, grid: false, mono: true , label: 'Roboto Condensed'   , height: 21, preview: 'font-family: \'Roboto Condensed\', Arial, sans-serif;'                                                   , small: true , google: 'Roboto Condensed'     , sizePx: 21, sizeCategory: 'S' , categories: ['pebbleos', 'modern', 'narrow']                            , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'FONT_KEY_ROBOTO_CONDENSED_21'     , fileName: null                                      , weight: 400 },
  { id: 11, grid: false, mono: true , label: 'Roboto'             , height: 49, preview: 'font-family: \'Roboto\', Arial, sans-serif; font-weight: 700;'                                           , small: false, google: 'Roboto'               , sizePx: 49, sizeCategory: 'L' , categories: ['pebbleos', 'modern', 'bold']                              , sidesAllowed: '1' , sidesWithSeconds: '0' , romanOk: false, resourceName: 'FONT_KEY_ROBOTO_BOLD_SUBSET_49'   , fileName: null                                      , mainClock: true , weight: 700 },
  { id: 12, grid: true , mono: false, label: 'Bitham'             , height: 30, preview: 'font-family: \'Montserrat\', \'Century Gothic\', sans-serif; font-weight: 700;'                          , small: false, google: 'Montserrat'           , sizePx: 30, sizeCategory: 'M' , approx: true, categories: ['pebbleos', 'modern', 'bold']                              , sidesAllowed: 2   , sidesWithSeconds: '1' , romanOk: true , resourceName: 'FONT_KEY_BITHAM_30_BLACK'         , fileName: null                                      , mainClock: true , weight: 700 },
  { id: 13, grid: false, mono: false, label: 'Bitham'             , height: 34, preview: 'font-family: \'Montserrat\', \'Century Gothic\', sans-serif; font-weight: 500;'                          , small: false, google: 'Montserrat'           , sizePx: 34, sizeCategory: 'M' , approx: true, categories: ['pebbleos', 'modern']                                      , sidesAllowed: 2   , sidesWithSeconds: '1' , romanOk: false, resourceName: 'FONT_KEY_BITHAM_34_MEDIUM_NUMBERS', fileName: null                                      , mainClock: true , weight: 500 },
  { id: 14, grid: false , mono: true , label: 'Bitcount Grid'      , height: 18, preview: 'font-family: \'Bitcount Grid Double\', \'Courier New\', monospace;'                                      , small: true, google: 'Bitcount Grid Double' , sizePx: 18, sizeCategory: 'S' , categories: ['digital']                                                 , sidesAllowed: 2   , sidesWithSeconds: '0' , romanOk: true , resourceName: 'BITCOUNTGRID_FONT_18'             , fileName: 'fonts/BitcountGridDouble-Light.ttf'      , mainClock: false , weight: 300 },
  { id: 15, grid: false , mono: false, label: 'Minecrafter'        , height: 12, preview: 'font-family: \'minecrafter_20\', \'Courier New\', monospace;'                                            , small: true , sizePx: 12, sizeCategory: 'XS', categories: ['pixelated', 'funky']                                      , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'MINECRAFTER_FONT_12'              , fileName: 'fonts/Minecrafter.ttf'                   , webfontFamily: 'minecrafter_20'   , webfontUrl: 'https://static.wfonts.com/download/data/2016/05/03/minecrafter-2-0/minecrafter_20.woff', webfontFormat: 'woff' },
  { id: 16, grid: false, mono: false, label: 'Alagard'            , height: 19, preview: 'font-family: \'alagard\', \'Century Gothic\', sans-serif;'                                               , small: true , sizePx: 19, sizeCategory: 'S' , categories: ['pixelated', 'stylish']                                    , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'ALAGARD_FONT_19'                  , fileName: 'fonts/alagard.ttf'                       , webfontFamily: 'alagard'          , webfontUrl: 'https://static.wfonts.com/download/data/2014/06/10/alagard/alagard.woff'               , webfontFormat: 'woff', weight: 400 },
  { id: 17, grid: false, mono: true , label: 'Bebas'              , height: 20, preview: 'font-family: \'Bebas Neue\', \'Century Gothic\', sans-serif; letter-spacing: 1px;'                       , small: true , google: 'Bebas Neue'           , sizePx: 20, sizeCategory: 'S' , categories: ['stylish', 'modern', 'narrow']                             , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'BEBAS_FONT_20'                    , fileName: 'fonts/BebasNeueBold.otf'                 , weight: 400 },
  { id: 18, grid: false , mono: true , label: 'Bytesized'          , height: 16, preview: 'font-family: \'Bytesized\', Impact, \'Arial Narrow\', sans-serif; font-weight: 400;'                     , small: true , google: 'Bytesized'            , sizePx: 16, sizeCategory: 'XS', categories: ['pixelated']                                               , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'BYTESIZED_FONT_16'                , fileName: 'fonts/Bytesized-Regular.ttf'             , mainClock: false, weight: 400 },
  { id: 19, grid: false , mono: true , label: 'M Plus 1C'          , height: 16, preview: 'font-family: \'M PLUS 1 Code\', Impact, \'Arial Narrow\', sans-serif; font-weight: 700;'                 , small: true , google: 'M PLUS 1 Code'        , sizePx: 16, sizeCategory: 'XS', categories: ['modern', 'bold']                                          , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'MPLUSBLACK_FONT_16'               , fileName: 'fonts/MPLUSRounded1c-Black.ttf'          , mainClock: false, weight: 700 },
  { id: 20, grid: false, mono: false, label: 'Noto Serif'         , height: 18, preview: 'font-family: \'Noto Serif\', Impact, \'Arial Narrow\', sans-serif; font-weight: 500; font-style: italic;', small: true , google: 'Noto Serif'           , sizePx: 18, sizeCategory: 'S' , categories: ['serif', 'italic']                                         , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'NOTOITALIC_FONT_18'               , fileName: 'fonts/NotoSerif-MediumItalic.ttf'        , mainClock: false, weight: 500, italic: true },
  { id: 21, grid: false, mono: true , label: 'Arcade'             , height: 18, preview: 'font-family: \'ArcadeClassic\', \'Courier New\', monospace;'                                             , small: true, sizePx: 18, sizeCategory: 'S' , categories: ['digital', 'pixelated']                                    , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'ARCADE_FONT_18'                   , fileName: 'fonts/ArcadeClassic.ttf'                 , mainClock: false, cdn: 'arcadeclassic' },
  { id: 22, grid: false, mono: false, label: 'DS Digital'         , height: 20, preview: 'font-family: \'DS-Digital\', \'Courier New\', monospace; font-weight: 700;'                              , small: true, sizePx: 20, sizeCategory: 'S' , categories: ['digital', 'bold']                                         , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'DSDIGIB_FONT_20'                  , fileName: 'fonts/DS-DIGIB.TTF'                      , mainClock: false, cdn: 'ds-digital'    },
  { id: 23, grid: false, mono: false, label: 'DS Digital (Italic)', height: 20, preview: 'font-family: \'DS-Digital\', \'Courier New\', monospace; font-weight: 700; font-style: italic;'          , small: true , sizePx: 20, sizeCategory: 'S' , categories: ['digital', 'bold', 'italic']                               , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'DSDIGIT_FONT_20'                  , fileName: 'fonts/DS-DIGIT.TTF'                      , mainClock: false, cdn: 'ds-digital'    },
  { id: 24, grid: false, mono: true , label: 'LCD'                , height: 18, preview: 'font-family: \'LCD Solid\', \'Courier New\', monospace;'                                                 , small: true , sizePx: 18, sizeCategory: 'S' , categories: ['digital', 'pixelated']                                    , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'LCDSOLID_FONT_18'                 , fileName: 'fonts/LCD_Solid.ttf'                     , webfontFamily: 'LCD Solid'        , webfontUrl: 'https://static.wfonts.com/download/data/2015/12/12/lcd-solid/LCD_Solid.woff'           , webfontFormat: 'woff', mainClock: false, weight: 400 },
  { id: 25, grid: false , mono: true , label: 'Radioland'          , height: 16, preview: 'font-family: \'Radioland\', \'Courier New\', monospace;'                                                 , small: true , sizePx: 16, sizeCategory: 'S' , categories: ['digital']                                                 , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'RADIOLAND_FONT_16'                , fileName: 'fonts/RADIOLAND.ttf'                     , mainClock: false, cdn: 'radioland'     },
  { id: 26, grid: false, mono: false, label: 'Nunito'             , height: 21, preview: 'font-family: \'Nunito\', \'Courier New\', monospace;'                                                    , small: true , google: 'Nunito'               , sizePx: 21, sizeCategory: 'S' , categories: ['stylish', 'modern', 'digital']                            , romanOk: true , resourceName: 'NUNITO_FONT_21'                   , fileName: 'fonts/Nunito-Bold.ttf'                   , mainClock: false, weight: 400, cdn: null            },
  { id: 27, grid: false , mono: true , label: 'Digital Dream'      , height: 13, preview: 'font-family: \'Digital dream\', \'Courier New\', monospace; letter-spacing: 1px;'                        , small: true , sizePx: 13, sizeCategory: 'XS', categories: ['digital']                                       , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'DIGITALDREAM_FONT_13'             , fileName: 'fonts/DIGITALDREAM.ttf'                  , cdn: 'digital-dream' },
  { id: 28, grid: false , mono: true , label: 'Digital Dream Narrow'      , height: 14, preview: 'font-family: \'Digital dream Narrow\', \'Courier New\', monospace; letter-spacing: 1px;'                        , small: true , sizePx: 14, sizeCategory: 'S', categories: ['digital', 'narrow']                                       , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'DIGITALDREAMNARROW_FONT_14'             , fileName: 'fonts/DIGITALDREAMNARROW.ttf'                  , cdn: 'digital-dream-narrow' },
  { id: 29, grid: true , mono: true , label: 'Digital Dream Fat'      , height: 15, preview: 'font-family: \'Digital dream Fat\', \'Courier New\', monospace; letter-spacing: 1px;'                        , small: true , sizePx: 15, sizeCategory: 'S', categories: ['digital', 'bold']                                       , sidesAllowed: null, sidesWithSeconds: null, romanOk: true , resourceName: 'DIGITALDREAMFAT_FONT_15'             , fileName: 'fonts/DIGITALDREAMFAT.ttf'                  , cdn: 'digital-dream-fat' },
  { id: 30, grid: true , mono: false, label: 'Bitham Light'       , height: 42, preview: 'font-family: \'Montserrat\', \'Century Gothic\', sans-serif; font-weight: 300; letter-spacing: 1px;'     , small: false, google: 'Montserrat'           , sizePx: 42, sizeCategory: 'L' , approx: true, categories: ['pebbleos', 'modern', 'thin']                              , sidesAllowed: 2   , sidesWithSeconds: '1' , romanOk: true , resourceName: 'FONT_KEY_BITHAM_42_LIGHT'         , fileName: null                                      , mainClock: true , weight: 300 },
  { id: 31, grid: true , mono: false, label: 'Bitham'             , height: 42, preview: 'font-family: \'Montserrat\', \'Century Gothic\', sans-serif; font-weight: 700; letter-spacing: 1px;'     , small: false, google: 'Montserrat'           , sizePx: 42, sizeCategory: 'L' , approx: true, categories: ['pebbleos', 'modern', 'bold']                              , sidesAllowed: 2   , sidesWithSeconds: '0' , romanOk: true , resourceName: 'FONT_KEY_BITHAM_42_BOLD'          , fileName: null                                      , mainClock: true , weight: 700 },
  { id: 34, grid: true , mono: false, label: 'SF Pixelate'        , height: 40, preview: 'font-family: \'SF Pixelate\', \'Courier New\', monospace;'                                               , small: false, sizePx: 48, sizeCategory: 'L' , categories: ['pixelated', 'digital', 'wide']                            , sidesAllowed: '1' , sidesWithSeconds: '0' , romanOk: true , resourceName: 'SFPIXELATE_FONT_48'               , fileName: 'fonts/SFPixelate.ttf'                    , webfontFamily: 'SF Pixelate'      , webfontUrl: 'https://static.wfonts.com/download/data/2016/06/04/sf-pixelate/SF Pixelate.woff'       , webfontFormat: 'woff', mainClock: true , weight: 400 },
  { id: 35, grid: true , mono: false, label: 'Alagard'            , height: 40, preview: 'font-family: \'alagard\', \'Century Gothic\', sans-serif; font-weight: 400;'                             , small: false, sizePx: 48, sizeCategory: 'L' , categories: ['pixelated', 'stylish', 'funky']                           , sidesAllowed: 2   , sidesWithSeconds: '1' , romanOk: true , resourceName: 'ALAGARD_FONT_48'                  , fileName: 'fonts/alagard.ttf'                       , webfontFamily: 'alagard'          , webfontUrl: 'https://static.wfonts.com/download/data/2014/06/10/alagard/alagard.ttf'                , webfontFormat: 'ttf' , mainClock: true , weight: 400 },
  { id: 36, grid: true , mono: true , label: 'Bebas'              , height: 40, preview: 'font-family: \'Bebas Neue\', \'Century Gothic\', sans-serif; letter-spacing: 1px;'                       , small: false, google: 'Bebas Neue'           , sizePx: 48, sizeCategory: 'L' , categories: ['stylish', 'modern', 'narrow']                             , sidesAllowed: 2   , sidesWithSeconds: '1' , romanOk: true , resourceName: 'BEBAS_FONT_48'                    , fileName: 'fonts/BebasNeueBold.otf'                 , mainClock: true , weight: 400 },
  { id: 37, grid: true , mono: false, label: 'Amita'              , height: 40, preview: 'font-family: \'Amita\', Impact, sans-serif; font-weight: 700;'                                           , small: false, google: 'Amita'                , sizePx: 48, sizeCategory: 'L' , categories: ['stylish', 'handwritten', 'thin', 'wide', 'serif']         , sidesAllowed: 2   , sidesWithSeconds: '0' , romanOk: true , resourceName: 'AMITA_FONT_48'                    , fileName: 'fonts/Amita-Bold.ttf'                    , mainClock: true , weight: 700 },
  { id: 38, grid: true , mono: false, label: 'Averia'             , height: 40, preview: 'font-family: \'Averia Serif Libre\', \'Courier New\', serif; font-weight: 700; font-style: italic;'      , small: false, google: 'Averia Serif Libre'   , sizePx: 48, sizeCategory: 'L' , categories: ['serif', 'italic', 'bold', 'wide']                         , sidesAllowed: '2' , sidesWithSeconds: '0' , romanOk: true , resourceName: 'AVERIA_FONT_48'                   , fileName: 'fonts/AveriaSerifLibre-BoldItalic.ttf'   , mainClock: true , weight: 700, italic: true },
  { id: 39, grid: true , mono: false, label: 'Bagel'              , height: 40, preview: 'font-family: \'Bagel Fat One\', \'Courier New\', monospace;'                                             , small: false, google: 'Bagel Fat One'        , sizePx: 48, sizeCategory: 'L' , categories: ['funky', 'bold', 'wide']                                   , sidesAllowed: '1' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'BAGEL_FONT_48'                    , fileName: 'fonts/BagelFatOne-Regular.ttf'           , mainClock: true , weight: 400 },
  { id: 40, grid: true , mono: false, label: 'Bricolage Grotesque', height: 40, preview: 'font-family: \'Bricolage Grotesque\', Impact, \'Arial Narrow\', sans-serif; font-weight: 700;'           , small: false, google: 'Bricolage Grotesque'  , sizePx: 48, sizeCategory: 'L' , categories: ['modern', 'bold', 'wide']                                  , sidesAllowed: '2' , sidesWithSeconds: '0' , romanOk: true , resourceName: 'BRICOLAGE_FONT_48'                , fileName: 'fonts/BricolageGrotesque.ttf'            , mainClock: true , weight: 700 },
  { id: 42, grid: true , mono: false, label: 'EmblemaOne'         , height: 40, preview: 'font-family: \'Emblema One\', \'Arial Narrow\', sans-serif; letter-spacing: 1px;'                        , small: false, google: 'Emblema One'          , sizePx: 48, sizeCategory: 'L' , categories: ['stylish', 'bold', 'wide', 'italic']                       , sidesAllowed: '1' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'EMBLEMA_FONT_48'                  , fileName: 'fonts/EmblemaOne-Regular.ttf'            , mainClock: true , weight: 400 },
  { id: 43, grid: true , mono: false, label: 'Fraunces'           , height: 40, preview: 'font-family: \'Fraunces\', Georgia, serif; font-weight: 700;'                                            , small: false, google: 'Fraunces'             , sizePx: 48, sizeCategory: 'L' , categories: ['serif', 'stylish', 'bold', 'funky']                       , sidesAllowed: '1' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'FRAUNCES_FONT_48'                 , fileName: 'fonts/Fraunces.ttf'                      , mainClock: true , weight: 700 },
  { id: 44, grid: true , mono: false, label: 'ZCOOL KuaiLe'       , height: 48, preview: 'font-family: \'ZCOOL KuaiLe\', \'Courier New\', monospace;'                                              , small: false, google: 'ZCOOL KuaiLe'         , sizePx: 48, sizeCategory: 'L' , categories: ['funky', 'handwritten', 'bold']                            , sidesAllowed: 2   , sidesWithSeconds: '0' , romanOk: true , resourceName: 'RESOURCE_ID_ZCOOL_FONT_48'        , fileName: 'fonts/ZCOOLKuaiLe-Regular.ttf'           , mainClock: true , weight: 400 },
  { id: 46, grid: true , mono: false, label: 'National Park'      , height: 40, preview: 'font-family: \'National Park\', Verdana, sans-serif; font-weight: 700;'                                  , small: false, google: 'National Park'        , sizePx: 48, sizeCategory: 'L' , categories: ['modern', 'stylish', 'bold']                               , sidesAllowed: '1' , sidesWithSeconds: '0' , romanOk: true , resourceName: 'NATIONALPARK_FONT_48'             , fileName: 'fonts/NationalPark-VariableFont_wght.ttf', mainClock: true , weight: 700 },
  { id: 47, grid: true , mono: false, label: 'Komika'             , height: 40, preview: 'font-family: \'Komika Hand Bold\', \'Comic Sans MS\', cursive;'                                          , small: false, sizePx: 48, sizeCategory: 'L' , categories: ['funky', 'bold', 'wide', 'handwritten', 'italic']          , sidesAllowed: '1' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'KOMIKAHB_FONT_48'                 , fileName: 'fonts/KOMIKAHB.ttf'                      , webfontFamily: 'Komika Hand Bold' , webfontUrl: 'https://static.wfonts.com/download/data/2015/07/08/komika-hand/Komika Hand Bold.woff'  , webfontFormat: 'woff', mainClock: true , weight: 400 },
  { id: 48, grid: true , mono: false, label: 'Open Runde'         , height: 40, preview: 'font-family: \'Open Runde\', Impact, \'Arial Narrow\', sans-serif; font-weight: 400;'                    , small: false, google: null                   , sizePx: 48, sizeCategory: 'L' , categories: ['modern', 'stylish']                                       , sidesAllowed: '2' , sidesWithSeconds: '0' , romanOk: true , resourceName: 'OPENRUNDE_FONT_48'                , fileName: 'fonts/OpenRunde-Regular.otf'             , mainClock: true , weight: 400, cdn: 'open-runde'    },
  { id: 50, grid: true , mono: false, label: 'StackSansHeadline'  , height: 40, preview: 'font-family: \'Stack Sans Headline\', \'Arial Narrow\', sans-serif;'                                     , small: false, google: 'Stack Sans Headline'  , sizePx: 48, sizeCategory: 'L' , categories: ['modern', 'narrow', 'thin', 'stylish']                     , sidesAllowed: '1' , sidesWithSeconds: '0' , romanOk: true , resourceName: 'STACKSANSHEADLINE_FONT_48'        , fileName: 'fonts/StackSansHeadline.ttf'             , mainClock: true , weight: 400 },
  { id: 51, grid: true , mono: false, label: 'Unbounded'          , height: 40, preview: 'font-family: \'Unbounded\', Impact, \'Arial Narrow\', sans-serif; font-weight: 500;'                     , small: false, google: 'Unbounded'            , sizePx: 48, sizeCategory: 'L' , categories: ['modern', 'stylish', 'bold', 'wide']                       , sidesAllowed: '1' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'UNBOUNDED_FONT_48'                , fileName: 'fonts/Unbounded-Medium.ttf'              , mainClock: true , weight: 500 },
  { id: 52, grid: true , mono: false, label: 'Wallpoet'           , height: 40, preview: 'font-family: \'Wallpoet\', Impact, \'Arial Narrow\', sans-serif;'                                        , small: false, google: 'Wallpoet'             , sizePx: 48, sizeCategory: 'L' , categories: ['stylish', 'funky', 'modern', 'bold', 'wide']              , sidesAllowed: '1' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'WALLPOET_FONT_48'                 , fileName: 'fonts/Wallpoet-Regular.ttf'              , mainClock: true , weight: 400 },
  { id: 53, grid: true , mono: false, label: 'ZalandoSans'        , height: 40, preview: 'font-family: \'Zalando Sans Expanded\', Impact, \'Arial Narrow\', sans-serif; font-weight: 500;'         , small: false, google: 'Zalando Sans Expanded', sizePx: 48, sizeCategory: 'L' , categories: ['modern', 'wide', 'bold', 'stylish']                       , sidesAllowed: '1' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'ZALANDOSANS_FONT_48'              , fileName: 'fonts/ZalandoSansExpanded-Medium.ttf'    , mainClock: true , weight: 500 },
  { id: 54, grid: true , mono: false, label: 'Rajdhani'           , height: 48, preview: 'font-family: Rajdhani, Impact, \'Arial Narrow\', sans-serif; font-weight: 600;'                          , small: false, google: 'Rajdhani'             , sizePx: 48, sizeCategory: 'L' , categories: ['modern', 'thin', 'narrow']                                , sidesAllowed: '2' , sidesWithSeconds: '1' , romanOk: true , resourceName: 'RAJDHANI_FONT_48'                 , fileName: 'fonts/Rajdhani-Medium.ttf'               , mainClock: true , weight: 600 },
  { id: 55, grid: true , mono: false, label: 'Jura'               , height: 40, preview: 'font-family: \'Jura\', Impact, \'Arial Narrow\', sans-serif; font-weight: 700;'                          , small: false, google: 'Jura'                 , sizePx: 48, sizeCategory: 'L' , categories: ['modern', 'bold', 'wide', 'stylish']                       , sidesAllowed: '1' , sidesWithSeconds: '0' , romanOk: true , resourceName: 'JURABOLD_FONT_48'                 , fileName: 'fonts/Jura-Bold.ttf'                     , mainClock: true , weight: 700 },
  { id: 56, grid: true , mono: false, label: 'DS Digital'         , height: 48, preview: 'font-family: \'DS-Digital\', \'Courier New\', monospace; font-weight: 700;'                              , small: false, sizePx: 48, sizeCategory: 'L' , categories: ['digital', 'bold', 'italic']                               , sidesAllowed: 2   , sidesWithSeconds: '0' , romanOk: true , resourceName: 'DSDIGIB_FONT_48'                  , fileName: 'fonts/DS-DIGIB.TTF'                      , mainClock: true , cdn: 'ds-digital'    },                                                                                                                                                         // see id 48,
  { id: 57, grid: true , mono: false, label: 'DS Digital (Italic)', height: 48, preview: 'font-family: \'DS-Digital\', \'Courier New\', monospace; font-weight: 700; font-style: italic;'          , small: false, sizePx: 48, sizeCategory: 'L' , categories: ['digital', 'bold', 'italic']                               , sidesAllowed: 2   , sidesWithSeconds: '0' , romanOk: true , resourceName: 'DSDIGIT_FONT_48'                  , fileName: 'fonts/DS-DIGIT.TTF'                      , mainClock: true , cdn: 'ds-digital'    },                                                                                                                                                         // see id 48,
  { id: 58, grid: true , mono: true , label: 'LCD'                , height: 48, preview: 'font-family: \'LCD Solid\', \'Courier New\', monospace;'                                                 , small: false, sizePx: 48, sizeCategory: 'L' , categories: ['digital', 'pixelated', 'bold']                            , sidesAllowed: '1' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'LCDSOLID_FONT_48'                 , fileName: 'fonts/LCD_Solid.ttf'                     , webfontFamily: 'LCD Solid'        , webfontUrl: 'https://static.wfonts.com/download/data/2015/12/12/lcd-solid/LCD_Solid.woff'           , webfontFormat: 'woff', mainClock: true , weight: 400 },
  { id: 59, grid: true , mono: false, label: 'Rebel Redux'        , height: 48, preview: 'font-family: \'RebelRedux\', \'Arial Narrow\', \'Impact\', sans-serif; font-weight: 500;'                , small: false, sizePx: 48, sizeCategory: 'L' , categories: ['stylish', 'funky', 'modern', 'thin', 'wide']              , sidesAllowed: '1' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'REBELREDUX_FONT_48'               , fileName: 'fonts/RebelRedux.ttf'                    , mainClock: true , cdn: 'rebelredux'    },                                                                                                                                                         // RebelRedux (dafont-only) is hosted on cdnfonts.com as a webfont -- see cdnFontLinks() in config-page.js. (Pizzadude, dafont-only) is hosted on cdnfonts.com as a webfont under its own name -- see cdnFontLinks() below.,
  { id: 60, grid: true , mono: false, label: 'Barlow Condensed'   , height: 52, preview: 'font-family: \'Barlow Condensed\', \'Courier New\', monospace; font-weight: 700; font-style: italic;'              , small: false, google: 'Barlow Condensed'     , sizePx: 52, sizeCategory: 'L' , approx: true, categories: ['stylish', 'modern', 'narrow', 'bold', 'italic']           , sidesAllowed: 2   , sidesWithSeconds: '1' , romanOk: true , resourceName: 'BARLOW_FONT_52'                   , fileName: 'fonts/BarlowCondensed-SemiBoldItalic.ttf', mainClock: true , weight: 700, italic: true },
  { id: 61, grid: true , mono: false, label: 'Nunito'             , height: 48, preview: 'font-family: \'Nunito\', \'Courier New\', monospace;'                                                    , small: false, google: 'Nunito'               , sizePx: 48, sizeCategory: 'L' , categories: ['stylish', 'modern', 'digital']                            , sidesAllowed: '1' , sidesWithSeconds: '0' , romanOk: true , resourceName: 'NUNITO_FONT_48'                   , fileName: 'fonts/Nunito-Bold.ttf'                   , mainClock: true , weight: 600, cdn: null            },
  { id: 62, grid: true , mono: true , label: 'Bitcount Grid'      , height: 48, preview: 'font-family: \'Bitcount Grid Double\', \'Courier New\', monospace;'                                      , small: false, google: 'Bitcount Grid Double' , sizePx: 48, sizeCategory: 'L' , categories: ['digital']                                                 , sidesAllowed: 2   , sidesWithSeconds: '0' , romanOk: true , resourceName: 'BITCOUNTGRID_FONT_48'             , fileName: 'fonts/BitcountGridDouble-Light.ttf'      , mainClock: true , weight: 300 },
  { id: 63, grid: true , mono: true , label: 'Major Mono Display' , height: 48, preview: 'font-family: \'Major Mono Display\', \'Courier New\', monospace;'                                        , small: false, google: 'Major Mono Display'   , sizePx: 48, sizeCategory: 'L' , categories: ['digital', 'thin', 'wide', 'stylish']                      , sidesAllowed: '0' , sidesWithSeconds: '-1', romanOk: true , resourceName: 'MAJORMONO_FONT_48'                , fileName: 'fonts/MajorMonoDisplay-Regular.ttf'      , mainClock: true , weight: 400 },
  // Digit-art sets for the Big Digital layout (src/c/rendering/clock/big_digital_lookup.c): CLOCK_FONT = id,
  // the watch uses id - 100 as the digit set. Not text fonts: only offered in the clock picker for that layout.
];

var FONT_MAX_CONTENT_ID = FONT_LOOKUP.reduce(function (max, f) { return Math.max(max, f.id); }, 0);

// 'mono' = every digit has the same width (flags set by hand, to be reviewed): the clock animations that slide or
// scroll digits in fixed cells look right only with such fonts.
var FONT_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'mono', label: 'Monospaced', mono: true },
  { id: 'digital', label: 'Digital' },
  { id: 'pixelated', label: 'Pixelated' },
  { id: 'stylish', label: 'Stylish' },
  { id: 'modern', label: 'Modern' },
  { id: 'funky', label: 'Funky' },
  { id: 'serif', label: 'Serif' },
  { id: 'italic', label: 'Italic' },
  { id: 'bold', label: 'Bold' },
  { id: 'thin', label: 'Thin' },
  { id: 'narrow', label: 'Narrow' },
  { id: 'wide', label: 'Wide' },
  { id: 'pebbleos', label: 'PebbleOS' },
  { id: 'large', label: 'Large', sizeCategory: 'L' },
  { id: 'medium', label: 'Medium', sizeCategory: 'M' },
  { id: 'small', label: 'Small', sizeCategory: 'S' },
  { id: 'tiny', label: 'Tiny', sizeCategory: 'XS' },
  { id: 'handwritten', label: 'Handwritten' }
];

var COLOR_SCHEMES = [
  { id: 0, grid: true, label: 'Ink on Snow', altLabel: 'Black on White', bg: '#ffffff', text: '#000000', accent: '#000000', mode: 'both' },
  { id: 1, grid: true, label: 'Chalk on Coal', altLabel: 'White on Black', bg: '#000000', text: '#ffffff', accent: '#ffffff', mode: 'both' },
  { id: 2, grid: true, label: 'Ruby Night', altLabel: 'Red on Black', bg: '#000000', text: '#ff0000', accent: '#ff0000', mode: 'both' },
  { id: 5, grid: true, label: 'Snow & Ember', altLabel: 'White on Black, Red accent', bg: '#000000', text: '#ffffff', accent: '#ff0000', mode: 'both' },
  { id: 6, grid: true, label: 'Ink & Garnet', altLabel: 'Black on White, Dark Red accent', bg: '#ffffff', text: '#000000', accent: '#550000', mode: 'both' },
  { id: 3, grid: true, label: 'Moonlight Navy', altLabel: 'White on Dark Blue', bg: '#000055', text: '#ffffff', accent: '#ffffff', mode: 'both' },
  { id: 4, grid: true, label: 'Signal Gold', altLabel: 'Yellow on Dark Blue', bg: '#000055', text: '#ffff00', accent: '#ffff00', mode: 'both' },
  { id: 8, grid: true, label: 'Ruby & Snow', altLabel: 'Red on Black, White accent', bg: '#000000', text: '#ff0000', accent: '#ffffff', mode: 'both' },

  { id: 12, grid: true, label: 'Cobalt Paper', altLabel: 'Dark blue on White, Blue accent', bg: '#ffffff', text: '#000055', accent: '#0000ff', mode: 'day' },
  { id: 13, grid: true, label: 'Forest Ink', altLabel: 'Dark green on White, Orange accent', bg: '#ffffff', text: '#005500', accent: '#ff5500', mode: 'day' },
  { id: 14, grid: true, label: 'Violet Ledger', altLabel: 'Violet on White, Yellow accent', bg: '#ffffff', text: '#550055', accent: '#ffff00', mode: 'day' },
  { id: 15, grid: true, label: 'Teal Signal', altLabel: 'Green on White, Orange accent', bg: '#ffffff', text: '#005555', accent: '#ff5500', mode: 'day' },
  { id: 16, grid: true, label: 'Garnet Paper', altLabel: 'Brown on White, Blue accent', bg: '#ffffff', text: '#550000', accent: '#0000aa', mode: 'day' },
  { id: 17, grid: true, label: 'Navy Ember', altLabel: 'Dark blue on White, Red accent', bg: '#ffffff', text: '#000055', accent: '#ff0000', mode: 'day' },
  { id: 18, grid: true, label: 'Evergreen Gold', altLabel: 'Green on Yellow, Orange accent', bg: '#ffffaa', text: '#005500', accent: '#aa5500', mode: 'day' },
  { id: 19, grid: true, label: 'Sunlit Indigo', altLabel: 'Dark Blue on Yellow, Orange accent', bg: '#ffffaa', text: '#000055', accent: '#aa0000', mode: 'day' },
  { id: 20, grid: true, label: 'Skyline Ink', altLabel: 'Dark Blue on Light Violet, Blue accent', bg: '#aaaaff', text: '#000000', accent: '#0000aa', mode: 'day' },
  { id: 21, grid: true, label: 'Mint & Charcoal', altLabel: 'Dark Green on Lime, Green accent', bg: '#aaffaa', text: '#000000', accent: '#005500', mode: 'day' },

  { id: 22, grid: true, label: 'Moonlit Cobalt', altLabel: 'White on Dark Blue, Light Blue accent', bg: '#000055', text: '#ffffff', accent: '#55ffff', mode: 'night' },
  { id: 23, grid: true, label: 'Ember Night', altLabel: 'White on Black, Orange accent', bg: '#000000', text: '#ffffff', accent: '#ff5500', mode: 'night' },
  { id: 24, grid: true, label: 'Aurora Green', altLabel: 'Light Green on Black, Green accent', bg: '#000000', text: '#aaffaa', accent: '#00aa00', mode: 'night' },
  { id: 25, grid: true, label: 'Violet Moon', altLabel: 'White on Dark Blue, violet accent', bg: '#000055', text: '#ffffff', accent: '#ff55ff', mode: 'night' },
  { id: 26, grid: true, label: 'Arctic Teal', altLabel: 'Light Blue on Black, Green accent', bg: '#000000', text: '#aaffff', accent: '#00aaaa', mode: 'night' },
  { id: 27, grid: true, label: 'Solar Flare', altLabel: 'Yellow on Black, Orange Accent', bg: '#000000', text: '#ffff00', accent: '#ff5500', mode: 'night' },
  { id: 28, grid: true, label: 'Ruby Eclipse', altLabel: 'White on Dark Red, Orange accent', bg: '#550000', text: '#ffffff', accent: '#ff5555', mode: 'night' },
  { id: 29, grid: true, label: 'Deep Forest', altLabel: 'White on Dark Green, Lime accent', bg: '#005500', text: '#ffffff', accent: '#aaff55', mode: 'night' },
  { id: 30, grid: true, label: 'Royal Night', altLabel: 'Light Yellow on Dark Blue, Light Blue accent', bg: '#000055', text: '#ffffaa', accent: '#aaaaff', mode: 'night' },
  { id: 31, grid: true, label: 'Copper Midnight', altLabel: 'Orange on Black, White accent', bg: '#000000', text: '#ffaa00', accent: '#ffffff', mode: 'night' }
];

var CORNER_COLOR_MODE_LABELS = ['MONO', 'ACC', 'PILL', 'COLOR'];

var CORNER_CATEGORIES = [
  {
    "id": "none",
    "label": "None",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M12 3 L12 11\"/><path d=\"M7 6.5 A8 8 0 1 0 17 6.5\"/></svg>",
    "items": [
      {
        "id": 0,
        "label": "None"
      }
    ]
  },
  {
    "id": "utilities",
    "label": "Utilities",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17.7 3.3a4.5 4.5 0 0 0-6 5.7L4 16.7a1.8 1.8 0 0 0 2.5 2.5L14.2 12a4.5 4.5 0 0 0 5.7-6l-2.8 2.8-2.1-2.1 2.7-2.7z\"/></svg>",
    "items": [
      {
        "id": 10,
        "label": "Battery",
        "preview": "82%"
      },
      {
        "id": 13,
        "label": "Location",
        "preview": "Innsbruck"
      },
      {
        "id": 17,
        "label": "Pebble logo /w battery bar",
        "preview": "LOGO"
      },
      {
        "id": 20,
        "label": "Bluetooth connection",
        "preview": "Connected"
      },
      {
        "id": 78,
        "label": "Bluetooth status (icon only)",
        "preview": "(bt)"
      },
      {
        "id": 228,
        "label": "Battery (icon only)",
        "preview": "(batt)"
      },
      { "id": 230, "label": "Battery icon (odd state only)", "preview": "(batt!)", "oddOf": 228 },
      { "id": 231, "label": "Bluetooth icon (odd state only)", "preview": "(bt!)", "oddOf": 78 },
      { "id": 232, "label": "Quiet Time icon (odd state only)", "preview": "(quiet!)", "oddOf": 108 },
      { "id": 240, "label": "Hourly beep (icon only)", "preview": "(bell)" },
      { "id": 241, "label": "Hourly beep icon (odd state only)", "preview": "(bell!)", "oddOf": 240 },
      { "id": 233, "label": "Battery + Bluetooth icons (odd states only)", "preview": "(batt!)(bt!)", "oddOf": 102 },
      { "id": 234, "label": "Battery + Bluetooth + Quiet Time icons (odd states only)", "preview": "(batt!)(bt!)(quiet!)", "oddOf": 112 },
      { "id": 235, "label": "Battery % + Bluetooth + Quiet Time (icons odd only)", "preview": "68% (bt!)(quiet!)", "oddOf": 118 },
      { "id": 236, "label": "Battery % + Bluetooth (icon odd only)", "preview": "68% (bt!)", "oddOf": 103 },
      {
        "id": 38,
        "label": "Altitude",
        "preview": "380m"
      },
      {
        "id": 85,
        "label": "Compass",
        "preview": "NNW"
      },
      {
        "id": 102,
        "label": "Battery + Bluetooth (icons only)",
        "preview": "(batt)(bt)"
      },
      {
        "id": 103,
        "label": "Battery % + Bluetooth",
        "preview": "68% (bt)"
      },
      {
        "id": 108,
        "label": "Quiet Time (icon only)",
        "preview": "(quiet)"
      },
      {
        "id": 109,
        "label": "Quiet Time (icon + ON/OFF)",
        "preview": "(spkr) OFF"
      },
      {
        "id": 112,
        "label": "Battery + Bluetooth + Quiet Time (icons only)",
        "preview": "(batt)(bt)(quiet)"
      },
      {
        "id": 113,
        "label": "Battery % + Quiet Time + Bluetooth (icon + ON/OFF each)",
        "preview": "82% (spkr)OFF (bt)ON"
      }
    ]
  },
  {
    "id": "health",
    "label": "Health",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M12 20.8c-.3 0-.6-.1-.8-.3C6.5 16.6 3 13.3 3 9.6 3 6.9 5.1 5 7.7 5c1.6 0 3.1.8 4.3 2.2C13.2 5.8 14.7 5 16.3 5 18.9 5 21 6.9 21 9.6c0 3.7-3.5 7-8.2 10.9-.2.2-.5.3-.8.3z\"/></svg>",
    "items": [
      {
        "id": 1,
        "label": "Heart rate",
        "preview": "72"
      },
      {
        "id": 2,
        "label": "Steps today",
        "preview": "5234"
      },
      {
        "id": 3,
        "label": "Step goal %",
        "preview": "68%"
      },
      {
        "id": 110,
        "label": "Calories burned today (resting + active)",
        "preview": "(flame) 1840"
      },
      {
        "id": 111,
        "label": "Active calories today",
        "preview": "(flame) 420"
      },
      {
        "id": 39,
        "label": "Sleep duration",
        "preview": "7h 32m"
      },
      {
        "id": 40,
        "label": "Restful sleep duration",
        "preview": "2h 15m"
      },
      {
        "id": 41,
        "label": "Sleep quality %",
        "preview": "42%"
      },
      {
        "id": 42,
        "label": "Bed time",
        "preview": "23:45"
      },
      {
        "id": 43,
        "label": "Wake time",
        "preview": "07:20"
      }
    ]
  },
  {
    "id": "date",
    "label": "Date",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\"/><line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\"/><line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\"/><rect x=\"7\" y=\"13\" width=\"3\" height=\"3\" fill=\"currentColor\" stroke=\"none\"/></svg>",
    "items": [
      {
        "id": 12,
        "label": "Short date",
        "preview": "Mon 15"
      },
      {
        "id": 19,
        "label": "Week number",
        "preview": "WK 34"
      },
      {
        "id": 21,
        "label": "Month Day (SEP 11)",
        "preview": "SEP 11"
      },
      {
        "id": 22,
        "label": "Day of month (11)",
        "preview": "11"
      },
      {
        "id": 23,
        "label": "Weekday short (MON)",
        "preview": "MON"
      },
      {
        "id": 24,
        "label": "Weekday long (Monday)",
        "preview": "Monday"
      },
      {
        "id": 25,
        "label": "Month short (SEP)",
        "preview": "SEP"
      },
      {
        "id": 26,
        "label": "Month long (September)",
        "preview": "September"
      },
      {
        "id": 27,
        "label": "Day/Month (11/9)",
        "preview": "11/9"
      },
      {
        "id": 28,
        "label": "Month/Day (9/11)",
        "preview": "9/11"
      },
      {
        "id": 29,
        "label": "Full date (24/9/2026)",
        "preview": "24/9/2026"
      },
      {
        "id": 30,
        "label": "Full date, imperial (9/24/26)",
        "preview": "9/24/26"
      },
      {
        "id": 98,
        "label": "Weekday + Day/Month (MON 24/9)",
        "preview": "MON 24/9"
      },
      {
        "id": 99,
        "label": "Weekday + Month/Day (MON 9/24)",
        "preview": "MON 9/24"
      }
    ]
  },
  {
    "id": "time",
    "label": "Time",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><line x1=\"12\" y1=\"12\" x2=\"12\" y2=\"6.5\"/><line x1=\"12\" y1=\"12\" x2=\"16\" y2=\"14\"/></svg>",
    "items": [
      {
        "id": 18,
        "label": "Time",
        "preview": "12:34"
      },
      {
        "id": 63,
        "label": "Time full (H:M:S)",
        "preview": "14:32:07"
      },
      {
        "id": 64,
        "label": "Hour, 24h leading zero (07)",
        "preview": "07"
      },
      {
        "id": 65,
        "label": "Hour, 24h (7)",
        "preview": "7"
      },
      {
        "id": 66,
        "label": "Hour, 12h (7)",
        "preview": "7"
      },
      {
        "id": 67,
        "label": "Minute (5)",
        "preview": "5"
      },
      {
        "id": 68,
        "label": "Minute, leading zero (05)",
        "preview": "05"
      },
      {
        "id": 69,
        "label": "Seconds (8)",
        "preview": "8"
      },
      {
        "id": 70,
        "label": "Second, leading zero (08)",
        "preview": "08"
      },
      {
        "id": 71,
        "label": "Seconds, tens digit",
        "preview": "3"
      },
      {
        "id": 72,
        "label": "Seconds, ones digit",
        "preview": "8"
      },
      {
        "id": 86,
        "label": "AM/PM",
        "preview": "PM"
      }
    ]
  },
  {
    "id": "timezone",
    "label": "Timezone",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><ellipse cx=\"12\" cy=\"12\" rx=\"4\" ry=\"9\"/><line x1=\"3\" y1=\"12\" x2=\"21\" y2=\"12\"/><path d=\"M4.5 7 C8 8.5, 16 8.5, 19.5 7\"/><path d=\"M4.5 17 C8 15.5, 16 15.5, 19.5 17\"/></svg>",
    "items": [
      {
        "id": 44,
        "label": "GMT+0 London",
        "preview": "LON 12:34"
      },
      {
        "id": 45,
        "label": "GMT+1 Paris / Berlin / Madrid",
        "preview": "PAR 13:34"
      },
      {
        "id": 46,
        "label": "GMT+2 Cairo",
        "preview": "CAI 14:34"
      },
      {
        "id": 47,
        "label": "GMT+3 Moscow",
        "preview": "MOW 15:34"
      },
      {
        "id": 48,
        "label": "GMT+4 Dubai",
        "preview": "DXB 16:34"
      },
      {
        "id": 49,
        "label": "GMT+5:30 Delhi / Mumbai",
        "preview": "DEL 18:04"
      },
      {
        "id": 50,
        "label": "GMT+6 Dhaka",
        "preview": "DAC 18:34"
      },
      {
        "id": 51,
        "label": "GMT+7 Bangkok / Jakarta",
        "preview": "BKK 19:34"
      },
      {
        "id": 52,
        "label": "GMT+8 Beijing / Shanghai / Singapore",
        "preview": "BJS 20:34"
      },
      {
        "id": 53,
        "label": "GMT+9 Tokyo",
        "preview": "TOK 21:34"
      },
      {
        "id": 54,
        "label": "GMT+10 Sydney",
        "preview": "SYD 22:34"
      },
      {
        "id": 55,
        "label": "GMT+12 Auckland",
        "preview": "AKL 00:34"
      },
      {
        "id": 56,
        "label": "GMT-5 New York",
        "preview": "NYC 07:34"
      },
      {
        "id": 57,
        "label": "GMT-6 Chicago",
        "preview": "CHI 06:34"
      },
      {
        "id": 58,
        "label": "GMT-7 Denver",
        "preview": "DEN 05:34"
      },
      {
        "id": 59,
        "label": "GMT-8 Los Angeles",
        "preview": "LAX 04:34"
      },
      {
        "id": 60,
        "label": "GMT-9 Anchorage",
        "preview": "ANC 03:34"
      },
      {
        "id": 61,
        "label": "GMT-10 Honolulu",
        "preview": "HNL 02:34"
      },
      {
        "id": 62,
        "label": "GMT-3 Sao Paulo",
        "preview": "SAO 09:34"
      }
    ]
  },
  {
    "id": "weather",
    "label": "Weather",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\"><circle cx=\"8\" cy=\"7.5\" r=\"3.2\" fill=\"currentColor\" stroke=\"none\"/><line x1=\"8\" y1=\"1\" x2=\"8\" y2=\"2.5\"/><line x1=\"1.5\" y1=\"7.5\" x2=\"3\" y2=\"7.5\"/><line x1=\"3.3\" y1=\"2.8\" x2=\"4.4\" y2=\"3.9\"/><path d=\"M6 20h11a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.2 10.8 3.8 3.8 0 0 0 6 20z\" fill=\"currentColor\" stroke=\"none\"/></svg>",
    "items": [
      {
        "id": 4,
        "label": "High / low temperature",
        "preview": "H72 L58C"
      },
      {
        "id": 5,
        "label": "Current conditions",
        "preview": "68F Clear"
      },
      {
        "id": 6,
        "label": "UV Index today",
        "preview": "UV5"
      },
      {
        "id": 107,
        "label": "Current UV index",
        "preview": "UV5"
      },
      {
        "id": 7,
        "label": "Rain chance today",
        "preview": "R20%"
      },
      {
        "id": 8,
        "label": "Humidity",
        "preview": "H45%"
      },
      {
        "id": 9,
        "label": "Wind",
        "preview": "W12"
      },
      {
        "id": 14,
        "label": "Visibility",
        "preview": "80%"
      },
      {
        "id": 15,
        "label": "Cloud cover",
        "preview": "45%"
      },
      {
        "id": 31,
        "label": "Weather icon",
        "preview": "(cloud)"
      },
      {
        "id": 32,
        "label": "Temp + weather icon",
        "preview": "20C"
      },
      {
        "id": 34,
        "label": "Pressure",
        "preview": "1013 hPa"
      },
      {
        "id": 35,
        "label": "Wind direction",
        "preview": "NW"
      },
      {
        "id": 36,
        "label": "Air quality",
        "preview": "AQI 42"
      },
      {
        "id": 37,
        "label": "Dew point",
        "preview": "12C"
      },
      {
        "id": 73,
        "label": "Current temp",
        "preview": "22C"
      },
      {
        "id": 74,
        "label": "High temp",
        "preview": "H 28C"
      },
      {
        "id": 75,
        "label": "Low temp",
        "preview": "L 11C"
      },
      {
        "id": 76,
        "label": "Weather icon + all temps",
        "preview": "22 H28 L11C"
      },
      {
        "id": 77,
        "label": "Feels like temp",
        "preview": "FL 20C"
      },
      {
        "id": 87,
        "label": "Weather in 1 hour",
        "preview": "(1h) 24C"
      },
      {
        "id": 88,
        "label": "Weather in 2 hours",
        "preview": "(2h) 23C"
      },
      {
        "id": 89,
        "label": "Weather in 3 hours",
        "preview": "(3h) 22C"
      },
      {
        "id": 90,
        "label": "Weather in 4 hours",
        "preview": "(4h) 21C"
      },
      {
        "id": 91,
        "label": "Weather in 5 hours",
        "preview": "(5h) 20C"
      },
      {
        "id": 92,
        "label": "Weather in 6 hours",
        "preview": "(6h) 19C"
      },
      {
        "id": 93,
        "label": "Weather in 1 day",
        "preview": "(1d) 24C"
      },
      {
        "id": 94,
        "label": "Weather in 2 days",
        "preview": "(2d) 22C"
      },
      {
        "id": 95,
        "label": "Weather in 3 days",
        "preview": "(3d) 20C"
      }
    ]
  },
  {
    "id": "astro",
    "label": "Astronomy",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.3\"><circle cx=\"12\" cy=\"12\" r=\"2.3\" fill=\"currentColor\" stroke=\"none\"/><ellipse cx=\"12\" cy=\"12\" rx=\"10\" ry=\"4\"/><ellipse cx=\"12\" cy=\"12\" rx=\"6.5\" ry=\"9\" transform=\"rotate(60 12 12)\"/><circle cx=\"21.3\" cy=\"12\" r=\"1.3\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"9.6\" cy=\"4.1\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/></svg>",
    "items": [
      {
        "id": 11,
        "label": "Moon phase",
        "preview": "Full"
      },
      {
        "id": 16,
        "label": "Sunrise / sunset",
        "preview": "19:42"
      }
    ]
  },
  {
    "id": "wide",
    "label": "Wide",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><line x1=\"3\" y1=\"12\" x2=\"21\" y2=\"12\"/><polyline points=\"8,7 3,12 8,17\"/><polyline points=\"16,7 21,12 16,17\"/></svg>",
    "items": [
      {
        "id": 100,
        "label": "Heart rate + steps",
        "preview": "72 5234"
      },
      {
        "id": 101,
        "label": "Bed time + wake time",
        "preview": "23:45 /07:20"
      },
      {
        "id": 104,
        "label": "Sleep times",
        "preview": "7h32m (2h15m) 42%"
      },
      {
        "id": 105,
        "label": "Long date + sunrise/sunset",
        "preview": "Mon 23 Sep 19:42"
      },
      {
        "id": 106,
        "label": "Long date + week number",
        "preview": "Mon 23 Sep WK34"
      },
      {
        "id": 96,
        "label": "Last weather update, long",
        "preview": "Last updated 12:34"
      },
      {
        "id": 97,
        "label": "Last weather update, short",
        "preview": "12:34"
      },
      {
        "id": 118,
        "label": "Battery + Bluetooth + Quiet Time (% for battery only)",
        "preview": "82% (bt)(spkr)"
      }
    ]
  },
  {
    "id": "phone",
    "label": "Phone, music & calendar",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"7\" y=\"2.5\" width=\"10\" height=\"19\" rx=\"2\"/><line x1=\"11\" y1=\"18.5\" x2=\"13\" y2=\"18.5\"/></svg>",
    "note": "Music complications work only on Android (a limit of the Pebble app's music plugin). Phone battery works on both Android and iOS (iOS reports it in 5% steps). Calendar complications show the next event that has not ended yet (24 h clock, all-day events skipped). All of them need plugins switched on in the Pebble app.",
    "items": [
      {
        "id": 226,
        "label": "Phone battery % (phone icon)",
        "preview": "(phone) 74%"
      },
      {
        "id": 227,
        "label": "Phone battery (icon only)",
        "preview": "(phone)"
      },
      { "id": 212, "label": "Music: album art + title - artist (scrolls on shake) - Android only", "preview": "(art) Title - Artist" },
      { "id": 213, "label": "Music: title - artist (scrolls on shake) - Android only", "preview": "Title - Artist" },
      { "id": 214, "label": "Music: track title, whole text (scrolls on shake) - Android only", "preview": "Long track title" },
      { "id": 215, "label": "Music: artist, whole text (scrolls on shake) - Android only", "preview": "Long artist name" },
      { "id": 216, "label": "Music: track title, line 2 - Android only", "preview": "(2nd line)" },
      { "id": 217, "label": "Music: track title, line 3 - Android only", "preview": "(3rd line)" },
      { "id": 218, "label": "Music: artist, line 2 - Android only", "preview": "(2nd line)" },
      { "id": 219, "label": "Music: artist, line 3 - Android only", "preview": "(3rd line)" },
      {
        "id": 220,
        "label": "Music: playback state (album art + play/pause) - Android only",
        "preview": "(art)(play)"
      },
      {
        "id": 221,
        "label": "Music: playback state + progress bar - Android only",
        "preview": "(art)(play)[==-]"
      },
      {
        "id": 222,
        "label": "Music: play/pause + track title - Android only",
        "preview": "(play) Track title"
      },
      {
        "id": 223,
        "label": "Music: play/pause + artist - Android only",
        "preview": "(play) Artist"
      },
      {
        "id": 224,
        "label": "Music: album art + track title - Android only",
        "preview": "(art) Track title"
      },
      {
        "id": 225,
        "label": "Music: progress bar + elapsed time - Android only",
        "preview": "[===--] 1:23"
      }
    ]
  },
  {
    "id": "plugins",
    "label": "Plugins",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 4.5a1.8 1.8 0 0 1 3.6 0V6H18a1 1 0 0 1 1 1v3.4h-1.5a1.8 1.8 0 0 0 0 3.6H19V18a1 1 0 0 1-1 1h-3.4v-1.5a1.8 1.8 0 0 0-3.6 0V19H7a1 1 0 0 1-1-1v-4H4.5a1.8 1.8 0 0 1 0-3.6H6V7a1 1 0 0 1 1-1h3z\"/></svg>",
    "items": [
      {
        "id": 200,
        "label": "Plugin data 1",
        "preview": "PLG"
      },
      {
        "id": 201,
        "label": "Plugin data 2",
        "preview": "PLG"
      },
      {
        "id": 202,
        "label": "Plugin data 3",
        "preview": "PLG"
      },
      {
        "id": 203,
        "label": "Plugin data 4",
        "preview": "PLG"
      },
      {
        "id": 204,
        "label": "Plugin data 5",
        "preview": "PLG"
      },
      {
        "id": 205,
        "label": "Plugin data 6",
        "preview": "PLG"
      },
      {
        "id": 206,
        "label": "Plugin data 7",
        "preview": "PLG"
      },
      {
        "id": 207,
        "label": "Plugin data 8",
        "preview": "PLG"
      },
      {
        "id": 208,
        "label": "Plugin data 9",
        "preview": "PLG"
      },
      {
        "id": 209,
        "label": "Plugin data 10",
        "preview": "PLG"
      },
      {
        "id": 210,
        "label": "Plugin data 11",
        "preview": "PLG"
      },
      {
        "id": 211,
        "label": "Plugin data 12",
        "preview": "PLG"
      }
    ]
  }
];

// Calendar events (Pebble calendar plugin), appended to the phone category.
CORNER_CATEGORIES.filter(function (c) { return c.id === 'phone'; })[0].items.push(
  { id: 237, label: 'Calendar: Event time: name (long names scroll on shake)', preview: '13:30 Meeting' },
  { id: 238, label: 'Calendar: Event start - end times', preview: '13:30-14:45' },
  { id: 239, label: 'Calendar: Event name (long names scroll on shake)', preview: 'Meeting' }
);

// Rain outlook (weather) and combined status icons with the hourly beep bell (utilities).
CORNER_CATEGORIES.filter(function (c) { return c.id === 'weather'; })[0].items.push(
  { id: 242, label: 'Rain outlook (rain only): icon + next rain', preview: '(rain) 30% in 3H' },
  { id: 243, label: 'Rain outlook (rain only): next rain', preview: '30% in 3H' },
  { id: 248, label: 'Precipitation outlook (rain, snow, sleet): icon + next', preview: '(rain) 30% snow in 3H' },
  { id: 249, label: 'Precipitation outlook (rain, snow, sleet): next', preview: '30% snow in 3H' }
);
CORNER_CATEGORIES.filter(function (c) { return c.id === 'utilities'; })[0].items.push(
  { id: 244, label: 'Battery + Bluetooth + Quiet Time + Hourly chimes (icons only)', preview: '(batt)(bt)(quiet)(bell)' },
  { id: 245, label: 'Bluetooth + Quiet Time + Hourly chimes (icons only)', preview: '(bt)(quiet)(bell)' },
  { id: 246, label: 'Battery + Bluetooth + Quiet Time + Hourly chimes icons (odd states only)', preview: '(batt!)(bt!)(quiet!)(bell!)', oddOf: 244 },
  { id: 247, label: 'Bluetooth + Quiet Time + Hourly chimes icons (odd states only)', preview: '(bt!)(quiet!)(bell!)', oddOf: 245 }
);

// Long predefined complications (phone-compiled sequences, see config/primitive-decompose.js).
CORNER_CATEGORIES.filter(function (c) { return c.id === 'wide'; })[0].items.push(
  { id: 250, label: 'Heart rate + steps + calories (icons and values)', preview: '(heart) 72 (steps) 5234 (flame) 1840' },
  { id: 251, label: 'Steps + calories (icons and values)', preview: '(steps) 5234 (flame) 1840' },
  { id: 252, label: 'Weather now + high and low', preview: '(sun) 21 (H24 L12)' },
  { id: 253, label: 'Battery + phone battery + Bluetooth + Quiet Time + Hourly chimes', preview: '(batt) 68% (phone) 74% (bt) (quiet) (bell)' },
  { id: 254, label: 'Battery + phone battery + Bluetooth + Quiet Time', preview: '(batt) 68% (phone) 74% (bt) (quiet)' }
);

// New in round 5: long date, daily high / low with arrow icons, icon-only long status rows.
CORNER_CATEGORIES.filter(function (c) { return c.id === 'date'; })[0].items.push(
  { id: 114, label: 'Long date (Mon 23 Sep)', preview: 'Mon 23 Sep' }
);
CORNER_CATEGORIES.filter(function (c) { return c.id === 'weather'; })[0].items.push(
  { id: 115, label: 'Daily high (arrow icon + temp)', preview: '(hi) 24' },
  { id: 116, label: 'Daily low (arrow icon + temp)', preview: '(lo) 12' }
);
CORNER_CATEGORIES.filter(function (c) { return c.id === 'wide'; })[0].items.push(
  { id: 117, label: 'Battery + phone battery + Bluetooth + Quiet Time + Hourly chimes (icons only)', preview: '(batt) (phone) (bt) (quiet) (bell)' },
  { id: 119, label: 'Battery + phone battery + Bluetooth + Quiet Time (icons only)', preview: '(batt) (phone) (bt) (quiet)' }
);

// Round 6: calendar start - end: description, weather with arrow-icon high / low sets, long weather with update time.
(function () {
  function cat(id) { return CORNER_CATEGORIES.filter(function (c) { return c.id === id; })[0]; }
  var cal = cat('phone') && cat('phone').items;
  if (cal) cal.push({ id: 120, label: 'Calendar: Event start - end: name (long names scroll on shake)', preview: '13:30 - 14:45: Meeting' });
  var w = cat('weather').items;
  w.push(
    { id: 121, label: 'Weather icon + now + high and low (arrow icons)', preview: '(sun) 21 (hi) 24 (lo) 12' },
    { id: 122, label: 'High and low (arrow icons)', preview: '(hi) 24 (lo) 12' },
    { id: 123, label: 'Temperature now + high and low (arrow icons)', preview: '21 (hi) 24 (lo) 12' }
  );
  cat('wide').items.push({ id: 124, label: 'Weather now + high and low (arrow icons) + last update', preview: '(sun) 21(hi) 24 (lo) 12 (refresh) 09:30' });
  cat('weather').items.push({ id: 124, label: 'Weather now + high and low (arrow icons) + last update', preview: '(sun) 21(hi) 24 (lo) 12 (refresh) 09:30' });
})();

// The Long ("wide") category lists every long complication again; each of them also sits in its own category
// (Utilities, Health, Date, Weather), so it can be found either way. The items are copies, so a category can group
// and filter them on its own.
(function () {
  function cat(id) { return CORNER_CATEGORIES.filter(function (c) { return c.id === id; })[0]; }
  function find(id) {
    for (var i = 0; i < CORNER_CATEGORIES.length; i++) {
      for (var j = 0; j < CORNER_CATEGORIES[i].items.length; j++) if (CORNER_CATEGORIES[i].items[j].id === id) return CORNER_CATEGORIES[i].items[j];
    }
    return null;
  }
  function copy(item) { var o = {}; Object.keys(item).forEach(function (k) { o[k] = item[k]; }); return o; }
  var wide = cat('wide'), own = { health: [100, 250, 251, 101, 104], date: [105, 106], weather: [252, 96, 97], utilities: [118, 253, 254, 117, 119] };
  // 1. the long items that only lived in "wide" are also offered in their own category
  Object.keys(own).forEach(function (k) {
    own[k].forEach(function (id) {
      var it = null;
      wide.items.forEach(function (w) { if (w.id === id) it = w; });
      if (it && !cat(k).items.some(function (x) { return x.id === id; })) cat(k).items.push(copy(it));
    });
  });
  // 2. long items that already live elsewhere are listed in "wide" too: Battery % + Quiet Time + Bluetooth, Bluetooth
  //    connection, the rain and precipitation outlooks
  [113, 20, 242, 243, 248, 249].forEach(function (id) {
    var it = find(id);
    if (it && !wide.items.some(function (x) { return x.id === id; })) wide.items.push(copy(it));
  });
})();

// Order of the "Content" dropdown: groups, each with its small heading, in the order shown. Items missing from a
// list keep their relative order after the listed ones (under the last group), so a new item can never vanish.
var CONTENT_GROUPS = {
  utilities: [
    ['Battery', [10, 228, 17]],
    ['Bluetooth', [20, 78]],
    ['Quiet Time', [108, 109]],
    ['Combined status', [102, 103, 112, 244, 245, 113]],
    ['Long status', [118, 253, 117, 254, 119]],
    ['Location & sensors', [13, 38, 85]]
  ],
  health: [
    ['Heart & activity', [1, 2, 3, 110, 111]],
    ['Sleep', [39, 40, 41, 42, 43]]
  ],
  date: [
    ['Day & weekday', [12, 22, 23, 24]],
    ['Long dates', [114, 105, 106]],
    ['Month', [21, 25, 26]],
    ['Numeric dates', [27, 28, 29, 30, 98, 99]],
    ['Week', [19]]
  ],
  time: [
    ['Clock', [18, 63, 86]],
    ['Hours', [64, 65, 66]],
    ['Minutes', [67, 68]],
    ['Seconds', [69, 70, 71, 72]]
  ],
  timezone: [
    ['Americas', [61, 60, 59, 58, 57, 56, 62]],
    ['Europe & Africa', [44, 45, 46, 47]],
    ['Asia', [48, 49, 50, 51, 52, 53]],
    ['Pacific', [54, 55]]
  ],
  weather: [
    ['Now', [5, 73, 77, 31, 32, 76]],
    ['Today', [4, 74, 75, 115, 116, 7, 6, 107]],
    ['High / low with arrows', [122, 123, 121]],
    ['Atmosphere', [8, 37, 34, 9, 35, 14, 15, 36]],
    ['Forecast: next hours', [87, 88, 89, 90, 91, 92]],
    ['Forecast: next days', [93, 94, 95]],
    ['Rain outlook (rain only)', [242, 243]],
    ['Precipitation outlook (any kind)', [248, 249]]
  ],
  astro: [
    ['Sun & Moon', [16, 11]],
    ['Planets', [79, 82, 81]],
    ['Sky events', [80, 83, 84]]
  ],
  wide: [
    ['Health', [100, 250, 251, 101, 104]],
    ['Date & sun', [105, 106]],
    ['Weather', [252, 121, 124, 96, 97]],
    ['Status', [118, 253, 117, 254, 119, 113, 20]],
    ['Outlooks', [242, 243, 248, 249]]
  ],
  phone: [
    ['Phone', [226, 227]],
    ['Calendar', [237, 238, 120, 239]],
    ['Music (Android only)', [212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225]]
  ]
};
CORNER_CATEGORIES.forEach(function (cat) {
  var groups = CONTENT_GROUPS[cat.id];
  if (!groups) return;
  var byId = {}, placed = {}, out = [];
  cat.items.forEach(function (it) { byId[it.id] = it; });
  groups.forEach(function (g) {
    g[1].forEach(function (id) {
      var it = byId[id];
      if (!it) return;
      it.group = g[0]; placed[id] = true; out.push(it);
      // "odd state only" variants ride along with their base item (they are not listed in the dropdown).
      cat.items.forEach(function (o) { if (o.oddOf === id && !placed[o.id]) { placed[o.id] = true; out.push(o); } });
    });
  });
  var lastGroup = groups[groups.length - 1][0];
  cat.items.forEach(function (it) { if (!placed[it.id]) { if (!it.oddOf) it.group = lastGroup; out.push(it); } });
  cat.items = out;
});

var MAX_FEATURES = CORNER_CATEGORIES.reduce(function (max, cat) {
  return cat.items.reduce(function (m, item) { return Math.max(m, item.id); }, max);
}, 0);


// Hourly chimes need a speaker (Pebble Time 2). On the other watches the bell icon is not offered:
// options that are only the bell are dropped; the combined status icons lose the bell (the ones that would then
// duplicate an existing Battery + Bluetooth + Quiet Time option are dropped, the others are renamed).
if (!platform.speaker) {
  var DROP_NO_SPEAKER = [240, 241, 244, 246, 253, 117];
  CORNER_CATEGORIES.forEach(function (cat) {
    cat.items = cat.items.filter(function (it) { return DROP_NO_SPEAKER.indexOf(it.id) < 0; });
    cat.items.forEach(function (it) {
      if (it.id === 245) { it.label = 'Bluetooth + Quiet Time (icons only)'; it.preview = '(bt)(quiet)'; }
      if (it.id === 247) { it.label = 'Bluetooth + Quiet Time icons (odd states only)'; it.preview = '(bt!)(quiet!)'; }
    });
  });
}

// Pebble Round 2 (gabbro) has no heart-rate sensor: the heart-rate complications (ids 1 and 100) are
// not offered there (and the watch build has no code for them).
if (platform.round) {
  CORNER_CATEGORIES.forEach(function (cat) {
    cat.items = cat.items.filter(function (it) { return it.id !== 1 && it.id !== 100 && it.id !== 250; });
  });
}

var FAQ_ITEMS = [
    ['What is Gridz?', 'Gridz is a digital-only watchface: four clock layouts (Bar, Top, Big and Grid), pictures or weather paintings as the background, and a big catalogue of complications. It grew out of my Modern and Eclipz watchfaces.'],
    ['Can I use my own picture as the background?', 'Yes. In Style, tick "Use custom background" and pick one of the predefined images, or upload your own into one of 9 slots: crop, pan and zoom it, choose a dithering method and an image style (neutral, black & white, sepia, vivid) and watch the live preview. The picture is converted to the watch\'s 64 colors and sent to the watch when you press Save (it can take around 20 seconds); after that it is stored on the watch and drawn behind the indices. Your 9 images are kept on the phone, so you can switch between them for different styles.'],
    ['Can a complication appear only when I shake the watch?', 'Yes. Open any complication position and tick "Show only when the watch is shaken" on the bottom. That complication stays hidden until you shake (or tap) the watch and then stays visible for the same number of seconds as the shake animation duration.'],
    ['I select a setting and nothing happens on my watch, is it a bug?', 'Have you pressed "Save" button on the bottom? The way settings work on peebble require you to send that configuration to the watch by confriming it - backing out or pressing back icon on top will just discard that without ever applying it to watch.'],
    ['I\'m pressing Save and still nothing happens on watch, are you sure this is not a bug?', 'Well, my last explanation for this could be color scheme that causes your changes to not be visible on the background of the watchface, check if you are making changes to right color scheme (day/night) and finally check the help icon by the option you are adjusting - it might contain a hint. Or maybe theres a checkbox that enables the change when shake animation is enabled? If nothing helps, restart watch. If still nothing, try reinstalling the watchface (remove it and add again to the watch). Give it some time, walk it off, maybe its up to higher powers.'],
    ['What are all those little pieces of text around the clock?', 'They are Complications: small info readouts (temperature, battery, weekday, wind direction, Moon phase and more). You can configure them in the "Complications" section of the settings page. Each available slot can be assigned a different piece of information such as temperature, battery, weekday, wind direction or Moon phase. Available positions depend on the selected marker style.'],
    ['Why can\'t I select a particular complication in one of the positions?', 'Each layout has only some positions: Bar and Top have an optional side column and a third row, Big has one line above and one below the digits, Grid has just the corners. Unavailable positions show N/A and are cleared. "Incompatible complications" lets Grid also use the top and bottom lines, but they will sit on top of the grid characters.'],
    ['Some fonts dont match the display on watch, why is that?', 'Fonts shown on this page are being fetched from the internet, could be outage of that particular font service or some internet hiccup. If issue persist you can always upload font file in the Debug section manually so the settings page has it on your phone - you can find all fonts in sources on my github or by searching the name up online - refer to help button next to font import button.'],
    ['Do I need to enter my location?', 'Gridz does not ask for the location permission. If you want sunrise/sunset, moon data and local weather to be exact, enter latitude and longitude (or search for a place) in the Location section; otherwise day and night switch at fixed hours (07:00 and 19:00).'],
    ['Why is the weather sometimes unavailable?', 'All weather data now comes from Pebble plugins: the weather plugin you chose in the Pebble app (or in the Weather section) and, optionally, the Modern extras plugin for cloud cover, pressure, air quality, aurora and ISS. The watchface has no weather service, key or account of its own, so check the plugin (its location, units and access settings) first. Data is refreshed periodically, not continuously.'],
    ['What does the refresh interval mean?', 'It sets the minimum time between automatic data updates. A shorter interval provides fresher information but can require more phone/network activity and will result in battery drain. A significant location change can trigger an earlier update.'],
    ['Can the clock digits have an outline?', 'Yes. The Outline setting adds a thin (1 px) or thick (2 px) outline to complications, the Top clock, and the Big and Grid digits. On the Big layout the outline is drawn in the background colour, which keeps the digits readable over a picture. Big digits can also be made translucent.'],
    ['What are the three icon styles?', 'Simple, Hollow and Full Color change how complication and weather icons are drawn. They do not change the underlying information.'],
    ['Can I have different colors at night? Its hard to see things on a bright dial in the dark.', 'Yes. Enable different nighttime colors in Colors section and configure a separate accent, background and main text palette. This lets you create a deliberately darker nighttime appearance.'],
    ['What are Style Presets?', 'Style Presets save the visual design of the watchface, including layout, colors, fonts, complication arrangement and related appearance settings. You can save several designs or export one as JSON and share with others and import one from someone. This will make it easier to have multiple appearances without having to switch watchfaces. You can also use schedule complication that will allow you to set different styles for different times automatically.'],
    ['What are Example Styles?', 'They are some presets that I created to help you explore possibilites of this watchface. You can pick one and start personalizing it from there, then save it as your style in My Styles section. If you are really proud of your style share it online and if I see it I might add it there in next update so more users can enjoy it. I lurk on r/pebble ;).'],
    ['What are the hourly vibrations?', 'Gridz can provide periodic vibration reminders just like my other watchfaces. You can configure the vibration type, interval, start and end time, active weekdays and whether Quiet Time should be overridden in Other section.'],
    ['Why is an option disabled?', 'Usually because another setting makes it incompatible, for example a clock font that is too wide for the selected layout. In the font picker of the Grid layout tick "Show incompatible fonts" to also see fonts that are not tuned for the 4x4 grid.'],
    ['What does semi-transparent mean?', 'For supported elements, semi-transparency lets some of the background remain visible through the graphic at the expense of contrast of given elements.'],
    ['Can I use a weather picture as the background?', 'Yes. In Style choose the weather background: the watch picks a painting of the Golden Gate Bridge that matches the current weather and time of day. Weather comes from your weather plugin, so install one and pick it in the Weather section.'],
    ['Can I change the units?', 'Yes. Weather settings include separate choices for temperature, wind speed, air quality and altitude units. You can find these in Weather section.'],
    ['Is my custom font installed on the watch?', 'No. Import font for preview is for the settings page only and affects only visuals on this page. It lets you see how a font would look while designing your face; it does not install the font on the Pebble or change the watch resources. This would require rebuilding the watchface - it is open sourced on my github so if you really want to make changes go there and go wild. I do not take responsibility for poor design decisions so you will be on your own ;)'],
    ['Why does the settings page show a live preview if it is not 100% representative?', 'Modern has many interacting visual settings. The live preview lets you experiment with layouts, colors, fonts and complication combinations and have general idea of your creation before sending the configuration to the watch. I\'m slowly working through the issues of the preview to make it better but I can\'t promise it will ever reach perfection of pebbleOS. If you use latest version of pebble app and pebbleOS you will be able to see changes almost live on the watch as well thus you dont have to relay on this imperfect preview.'],
    ['Wow you finally implemented fixedpoint?', 'Hi Heiko, how\'s it going?'],
    ['When are you going to respond to my email?', 'I wish I had mental capacity to respond to every email. Maybe it\'s in spam? Maybe I missed it? Maybe I saw it and left it for later as I didnt want to be seem as overly responsive and inviting to conversation then I realised I was supposed to respond to it 3 months later at which point its too late so I pretend I never got it to avoid being seen as an asshole? IDK. Don\'t take this personally.'],
    ['I smell AI in here, did you generate this slop?', 'You are absolutely right! I apologize for the previous oversight. You have demonstrated incredible insight here, and your observation is 100% correct.<br><br>That\'s a great catch! Here is the revised, fully updated response tailored specifically to your exact slop preferences...'],
    ['This is wonderful, how can I send you some gold?', 'Theres Donate button on top of the page, go wild!'],
    ['I thought you were dead?', 'The reports of my death are greatly exaggerated.'],
    ['I want to create a watchface, how did you make this one?', 'Oh well, if it is not such complicated project I suggest just use Claude skill to create pebble watchfaces, otherwise I\'d start with pebble docs and example watchfaces.'],
    ['How much time did this take you?', 'Too much. I spent quite a few nights working on this, thats even using ChatGPT, Claude and Gemini for both simple tasks offload and harder parts research (Claude has even implemented most of the astronomy in here and ported rendering logic from C to JS preview and wrote all scripts for including C resources into this settings page, its quite impressive slop tbh. Despite that it wasnt an easy project. Most of the commit history is on my github, so you can see it for yourself in there.'],
    ['Will AI kill us all?', 'OK Doomer. Just be nice to robots and you will be fine ;)'],
    ['When are you finally going to update your old watchfaces?', 'About that. Its way long overdue, good news is that this is going to be easier now since I\'ve done this one and I\'m on a bit of a roll. I dont want to make any promises but that should be soon (tm)'],
    ['I found a bug, can you fix it?', 'Well, you can send me a donation with brief bug description - this has the highest chances of catching my attention. Your second best shot is basically going to github and either reaching out in there or even fixing it yourself. Emailing me is last resort, I\m not known for following email bug reports'],
    ['Why there are so many questions?', 'Why are you reading them?'],
    ['I have a great idea, can you add this?', 'Oh well, I\'ve reached the physical limits of this app (you might have noticed it took a while to install and this page has loading progress bar) so I\'ll most likely have to decline. But if you are really dedicated you might grab some good codex LLM, throw in github link to this project and describe what you want. Chances are non-zero that it might produce what you want and these tools are getting better every day and will put me out of job. Or find me in McDonalds when I\'ll be flipping burgers and reminiscing my programming carrer.']
];

module.exports = {
  FONT_LOOKUP: FONT_LOOKUP,
  FONT_MAX_CONTENT_ID: FONT_MAX_CONTENT_ID,
  FONT_CATEGORIES: FONT_CATEGORIES,
  COLOR_SCHEMES: COLOR_SCHEMES,
  CORNER_COLOR_MODE_LABELS: CORNER_COLOR_MODE_LABELS,
  CORNER_CATEGORIES: CORNER_CATEGORIES,
  MAX_FEATURES: MAX_FEATURES,
  FAQ_ITEMS: FAQ_ITEMS
};

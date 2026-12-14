// GENERATED FILE -- do not hand-edit.
// Produced by scripts/generate-backgrounds.js from resources/{square,round}/backgrounds/<n>.png.
#pragma once

#include <pebble.h>
#include "../rendering/dial/bg_picture.h"

// Number of predefined background images compiled into this build.
#define BG_PRESET_COUNT 9

// Resource id of predefined background <n> (1-based, the number in the PNG
// file name), or 0 when there is no such image.
// On a round watch only the presets that have a resources/round/backgrounds/<n>.png exist.
static inline BgPicture bg_preset_picture(uint8_t n) {
#ifdef PBL_ROUND
  switch (n) {
    case 1: return BG_PIC2(RESOURCE_ID_BG_PRESET_1_P0, RESOURCE_ID_BG_PRESET_1_P1);
    case 2: return BG_PIC2(RESOURCE_ID_BG_PRESET_2_P0, RESOURCE_ID_BG_PRESET_2_P1);
    case 3: return BG_PIC2(RESOURCE_ID_BG_PRESET_3_P0, RESOURCE_ID_BG_PRESET_3_P1);
    case 4: return BG_PIC2(RESOURCE_ID_BG_PRESET_4_P0, RESOURCE_ID_BG_PRESET_4_P1);
    case 5: return BG_PIC2(RESOURCE_ID_BG_PRESET_5_P0, RESOURCE_ID_BG_PRESET_5_P1);
    case 6: return BG_PIC2(RESOURCE_ID_BG_PRESET_6_P0, RESOURCE_ID_BG_PRESET_6_P1);
    case 7: return BG_PIC2(RESOURCE_ID_BG_PRESET_7_P0, RESOURCE_ID_BG_PRESET_7_P1);
    case 8: return BG_PIC2(RESOURCE_ID_BG_PRESET_8_P0, RESOURCE_ID_BG_PRESET_8_P1);
    case 9: return BG_PIC2(RESOURCE_ID_BG_PRESET_9_P0, RESOURCE_ID_BG_PRESET_9_P1);
    default: return BG_PIC_NONE;
  }
#else
  switch (n) {
    case 1: return BG_PIC2(RESOURCE_ID_BG_PRESET_1_P0, RESOURCE_ID_BG_PRESET_1_P1);
    case 2: return BG_PIC2(RESOURCE_ID_BG_PRESET_2_P0, RESOURCE_ID_BG_PRESET_2_P1);
    case 3: return BG_PIC2(RESOURCE_ID_BG_PRESET_3_P0, RESOURCE_ID_BG_PRESET_3_P1);
    case 4: return BG_PIC2(RESOURCE_ID_BG_PRESET_4_P0, RESOURCE_ID_BG_PRESET_4_P1);
    case 5: return BG_PIC2(RESOURCE_ID_BG_PRESET_5_P0, RESOURCE_ID_BG_PRESET_5_P1);
    case 6: return BG_PIC2(RESOURCE_ID_BG_PRESET_6_P0, RESOURCE_ID_BG_PRESET_6_P1);
    case 7: return BG_PIC2(RESOURCE_ID_BG_PRESET_7_P0, RESOURCE_ID_BG_PRESET_7_P1);
    case 8: return BG_PIC2(RESOURCE_ID_BG_PRESET_8_P0, RESOURCE_ID_BG_PRESET_8_P1);
    case 9: return BG_PIC2(RESOURCE_ID_BG_PRESET_9_P0, RESOURCE_ID_BG_PRESET_9_P1);
    default: return BG_PIC_NONE;
  }
#endif
}
static inline uint32_t bg_preset_resource_id(uint8_t n) { return bg_preset_picture(n).id[0]; }

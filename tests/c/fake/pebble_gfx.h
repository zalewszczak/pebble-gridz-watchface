// Extra Pebble graphics declarations for host tests that run frame-buffer code (tile_effects_test.c).
#pragma once
#include "pebble.h"
#define GTextOverflowModeFill 1
#define GTextAlignmentRight 2
#define GCornerNone 0
typedef int GCornerMask;
typedef struct GBitmap GBitmap;
typedef struct { uint8_t *data; int16_t min_x, max_x; } GBitmapDataRowInfo;
typedef uint32_t TimeUnits;
#define MINUTE_UNIT 2
#define HOUR_UNIT 4
typedef int HealthMetric; typedef int32_t HealthValue;
typedef struct AppTimer AppTimer;
GBitmap *gbitmap_create_with_resource(uint32_t); GBitmap *gbitmap_create_as_sub_bitmap(const GBitmap*, GRect); void gbitmap_destroy(GBitmap*);
GRect gbitmap_get_bounds(const GBitmap*); GBitmapDataRowInfo gbitmap_get_data_row_info(const GBitmap*, uint16_t);
GBitmap *graphics_capture_frame_buffer(GContext*); bool graphics_release_frame_buffer(GContext*, GBitmap*);
void graphics_context_set_fill_color(GContext*, GColor); void graphics_context_set_text_color(GContext*, GColor);
void graphics_fill_rect(GContext*, GRect, uint16_t, GCornerMask); void graphics_fill_circle(GContext*, GPoint, uint16_t);
void graphics_draw_text(GContext*, const char*, GFont, GRect, GTextOverflowMode, GTextAlignment, void*);
GPoint layer_convert_point_to_screen(const Layer*, GPoint); GRect layer_get_bounds(const Layer*); GRect layer_get_unobstructed_bounds(const Layer*); GColor *gbitmap_get_palette(GBitmap*);
void layer_mark_dirty(Layer*); Layer *layer_create(GRect); void layer_destroy(Layer*); void layer_add_child(Layer*, Layer*);
void layer_set_update_proc(Layer*, void (*)(Layer*, GContext*));
bool clock_is_24h_style(void); void time_ms(time_t*, uint16_t*);
AppTimer *app_timer_register(uint32_t, void (*)(void*), void*); void app_timer_cancel(AppTimer*);
#define GColorWhite ((GColor){0xFF})
#define GColorRed ((GColor){0xF0})
#define GColorGreen ((GColor){0xCC})
#define GColorBlue ((GColor){0xC3})
#define GColorFromRGB(r,g,b) ((GColor){0xFF})
#define GPoint(x, y) ((GPoint){(x), (y)})
#define GPointZero ((GPoint){0, 0})
enum { HealthMetricStepCount };
typedef enum { GBitmapFormat1Bit = 0, GBitmapFormat8Bit, GBitmapFormat1BitPalette } GBitmapFormat; GBitmapFormat gbitmap_get_format(const GBitmap*); uint8_t *gbitmap_get_data(const GBitmap*); uint16_t gbitmap_get_bytes_per_row(const GBitmap*);

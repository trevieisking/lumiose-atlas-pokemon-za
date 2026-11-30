#include <stdlib.h>
#include "flite.h"

extern cst_voice *register_cmu_us_slt(const char *directory);

static cst_voice *voice;
static cst_wave *wave;

int atlas_render(const char *text)
{
    if (!voice) {
        flite_init();
        voice = register_cmu_us_slt(NULL);
        if (!voice) return 0;
    }
    if (wave) delete_wave(wave);
    wave = flite_text_to_wave(text, voice);
    return wave && wave->num_channels == 1 ? wave->num_samples : 0;
}

const short *atlas_samples(void)
{
    return wave ? wave->samples : NULL;
}

int atlas_sample_rate(void)
{
    return wave ? wave->sample_rate : 0;
}

void atlas_release(void)
{
    if (wave) delete_wave(wave);
    wave = NULL;
}

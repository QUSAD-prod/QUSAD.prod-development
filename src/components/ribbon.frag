#version 300 es
precision highp float;

in vec3 normal;
in vec3 position;
in vec2 profile;
uniform bool lightMode;
uniform vec3 ship;
uniform float stage, reveal;
out vec4 color;

float strip(float x, float width, float feather) {
  return 1.0 - smoothstep(width, width + feather, abs(x));
}

void main() {
  vec3 n = normalize(normal);
  vec3 eye = normalize(vec3(0, 0, 10.526) - position);
  vec3 r = reflect(-eye, n);
  float rim = pow(1.0 - abs(dot(eye, n)), 3.0);
  float band = dot(r, vec3(0.32, 0.90, -0.29));
  float light = dot(r, vec3(-0.84, 0.18, 0.51));

  // Long studio softboxes, a narrow kicker and spectral edges on the bevel.
  vec3 metal = vec3(0.025, 0.034, 0.069);
  metal += vec3(0.46, 0.51, 0.66) * strip(band - 0.44, 0.015, 0.36);
  metal += vec3(0.67, 0.69, 0.74) * strip(band - 0.59, 0.008, 0.105);
  metal += vec3(0.58, 0.64, 0.78) * strip(light + 0.58, 0.03, 0.22);
  metal += vec3(0.82, 0.89, 1.0) * strip(light - 0.73, 0.001, 0.04);
  metal += vec3(0.25, 0.28, 0.44) * strip(band + 0.69, 0.04, 0.22);
  vec3 tint = mix(vec3(0.46, 0.27, 0.99), vec3(0.16, 0.63, 1.0), 0.5 + 0.5 * sin(r.x * 6.0 + position.y));
  metal += tint * (0.72 * strip(band + 0.55, 0.004, 0.058) + 0.48 * rim);
  float edge = abs(profile.x);
  metal *= 1.0 - 0.68 * strip(edge - 0.918, 0.005, 0.012);
  metal += vec3(0.64, 0.73, 1.0) * strip(edge - 0.948, 0.001, 0.008);
  metal += rim * vec3(0.46, 0.54, 0.72);
  metal *= 0.47 + 0.53 * smoothstep(-1.65, 0.85, position.z);
  if (lightMode) {
    // Broad sky reflection with blue shadows and narrow highlights on the folds.
    float sky = smoothstep(-0.85, 0.8, r.y + r.x * 0.36);
    vec3 pearl = mix(vec3(0.24, 0.33, 0.62), vec3(0.82, 0.89, 1.0), sky);
    pearl -= vec3(0.23, 0.25, 0.22) * strip(band + 0.18, 0.012, 0.24);
    pearl += (tint - 0.5) * 0.25;
    metal = pearl * (0.72 + 0.23 * smoothstep(-1.6, 0.9, position.z)) + metal * 0.60;
  }
  vec3 delta = ship - position;
  float spill = 1.0 / (1.0 + 2.25 * dot(delta, delta));
  metal += vec3(.072, .27, .66) * stage * spill * 2.4;
  color = vec4(metal * reveal, reveal);

}

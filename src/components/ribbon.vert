#version 300 es
precision highp float;

uniform float time;
uniform vec2 pointer;
uniform vec4 view;
uniform float stage, orbit, retreat;
uniform int sides;
uniform int segments;
out vec3 normal;
out vec3 position;
out vec2 profile;

mat2 rotate(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c, s, -s, c);
}

// A closed trefoil. Its double winding separates the front and back passes.
vec3 path(float u) {
  float radius = 1.65 + 0.72 * cos(3.0 * u);
  return vec3(radius * cos(2.0 * u), radius * sin(2.0 * u), 0.94 * sin(3.0 * u));
}

vec3 surface(float u, vec2 section) {
  vec3 tangent = normalize(path(u + 0.001) - path(u - 0.001));
  vec3 across = normalize(cross(tangent, vec3(0, 0, 1)));
  vec3 up = cross(across, tangent);
  float twist = u + 0.55 * sin(3.0 * u + time * 0.32) + 0.19 * time;
  vec2 offset = rotate(twist) * (section * vec2(0.65, 0.245) * (1.0 - 0.37 * stage));
  return path(u) + across * offset.x + up * offset.y;
}

// Rounded rectangular cross-section with a continuous bevel.
vec2 bevel(float v) {
  vec2 p = vec2(cos(v), sin(v));
  vec2 square = p * p;
  return p * inversesqrt(sqrt(dot(square, square)));
}

vec3 orient(vec3 p) {
  p.yz = rotate(mix(0.44 + 0.32 * sin(time * 0.23) + pointer.y, 0.22 - 0.39 * orbit, stage)) * p.yz;
  p.xz = rotate(mix(0.36 * cos(time * 0.19) + pointer.x, 0.54 - 1.02 * orbit, stage)) * p.xz;
  p.xy = rotate(mix(-0.45 + time * 0.12, -0.84 + orbit * 0.58, stage)) * p.xy;
  return p;
}

void main() {
  // Adjacent strips share their seam via degenerate triangles.
  int stride = 2 * (sides + 1);
  int row = gl_VertexID / stride;
  int i = gl_VertexID % stride;
  float u = 6.2831853 * float(row + i % 2) / float(segments);
  float v = 6.2831853 * float(i / 2) / float(sides);
  profile = bevel(v);
  position = orient(surface(u, profile));
  vec3 du = surface(u + 0.002, profile) - surface(u - 0.002, profile);
  vec3 dv = surface(u, bevel(v + 0.002)) - surface(u, bevel(v - 0.002));
  normal = orient(normalize(cross(du, dv)));

  position.z += retreat;
  float d = 1.0 / 0.095 - position.z;
  gl_Position = vec4(position.xy * view.zw + view.xy * d, 1.0014*d - .140098, d);
}

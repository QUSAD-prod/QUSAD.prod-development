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
// The exact path derivative avoids two extra path samples per frame vector.
mat3 frameAt(float u) {
  float c = cos(3.0 * u), s = sin(3.0 * u);
  float radius = 1.65 + 0.72 * c;
  vec2 radial = vec2(cos(2.0 * u), sin(2.0 * u));
  vec3 center = vec3(radius * radial, 0.94 * s);
  vec2 dxy = -2.16 * s * radial + 2.0 * radius * vec2(-radial.y, radial.x);
  vec3 tangent = normalize(vec3(dxy, 2.82 * c));
  vec3 across = normalize(cross(tangent, vec3(0, 0, 1)));
  vec3 up = cross(across, tangent);
  float twist = u + 0.55 * sin(3.0 * u + time * 0.32) + 0.19 * time;
  mat2 basis = rotate(twist) * (1.0 - 0.37 * stage);
  mat2x3 axes = mat2x3(across, up) * basis;
  return mat3(axes[0] * 0.65, axes[1] * 0.245, center);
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
  mat3 frame = frameAt(u);
  vec3 point = vec3(profile, 1.0);
  position = orient(frame * point);
  vec3 du = (frameAt(u + 0.002) - frameAt(u - 0.002)) * point;
  // x^4 + y^4 = 1, so the profile tangent is perpendicular to (x^3, y^3).
  vec2 cube = profile * profile * profile;
  vec3 dv = frame * vec3(-cube.y, cube.x, 0.0);
  normal = orient(normalize(cross(du, dv)));

  position.z += retreat;
  float d = 1.0 / 0.095 - position.z;
  gl_Position = vec4(position.xy * view.zw + view.xy * d, 1.0014*d - .140098, d);
}

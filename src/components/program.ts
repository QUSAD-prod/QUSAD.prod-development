export function makeProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program=gl.createProgram();
  if(!program) throw new Error('Cannot allocate WebGL program');
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader=gl.createShader(type);
    if(!shader) { gl.deleteProgram(program); throw new Error('Cannot allocate WebGL shader'); }
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    const message=gl.getProgramInfoLog(program) || 'Unable to link WebGL program';
    gl.deleteProgram(program);
    throw new Error(message);
  }
  const locations=new Map<string, WebGLUniformLocation|null>();
  function at(name: string) {
    if (!locations.has(name)) locations.set(name,gl.getUniformLocation(program,name));
    return locations.get(name)!;
  }
  return {program,at};
}

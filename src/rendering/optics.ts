import { m35Optics as lens } from "../profiles/gold200";
export const rows = 128;
export type Strip = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  output: Uint8ClampedArray,
) => void;

// Input includes a border row above and below each strip.
export const soften: Strip = (pixels, width, height, output) => {
  const stride = width * 4;
  for (let i = 0; i < height * stride; i++) {
    const j = i + stride;
    const x = i % stride;
    const sum =
      pixels[j - stride]! +
      pixels[j + stride]! +
      pixels[x < 4 ? j : j - 4]! +
      pixels[x >= stride - 4 ? j : j + 4]!;
    output[i] = Math.floor(
      ((lens.divisor - 4 * lens.neighborWeight) * pixels[j]! +
        sum * lens.neighborWeight +
        lens.divisor / 2) /
        lens.divisor,
    );
  }
};

export function accelerator(width: number) {
  const canvas = new OffscreenCanvas(width, rows);
  const gl = canvas.getContext("webgl2", {
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
  });
  if (!gl) throw Error("WebGL unavailable");
  function dispose() {
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.width = canvas.height = 1;
  }
  try {
    const program = gl.createProgram()!;
    for (const [kind, src] of [
      [
        gl.VERTEX_SHADER,
        `#version 300 es
 void main(){
 vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);
 gl_Position=vec4(p,0.,1.);
 }`,
      ],
      [
        gl.FRAGMENT_SHADER,
        `#version 300 es
 precision highp float;
 precision highp int;
 uniform highp usampler2D source;
 out vec4 color;
 void main(){
 ivec2 p=ivec2(gl_FragCoord.xy)+ivec2(0,1);
 int last=textureSize(source,0).x-1;
 uvec4 sum=texelFetch(source,ivec2(max(0,p.x-1),p.y),0)+texelFetch(source,ivec2(min(last,p.x+1),p.y),0)
 +texelFetch(source,p+ivec2(0,-1),0)+texelFetch(source,p+ivec2(0,1),0);
 uvec4 v=(texelFetch(source,p,0)*${lens.divisor - 4 * lens.neighborWeight}u+sum*${lens.neighborWeight}u+${lens.divisor / 2}u)/${lens.divisor}u;
 color=vec4(v)/255.;
 }`,
      ],
    ] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader) ?? "Shader failed");
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error("Shader link failed");
    gl.useProgram(program);
    gl.disable(gl.DITHER);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const run: Strip = (pixels, w, h, output) => {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8UI,
        w,
        h + 2,
        0,
        gl.RGBA_INTEGER,
        gl.UNSIGNED_BYTE,
        new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength),
      );
      gl.viewport(0, 0, w, h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(
        0,
        0,
        w,
        h,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(output.buffer, output.byteOffset, output.byteLength),
      );
      if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
        throw Error("WebGL interrupted");
    };
    return { run, dispose };
  } catch (e) {
    dispose();
    throw e;
  }
}

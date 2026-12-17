// Minimal WebGL shader/program derleyici ve KHR_parallel_shader_compile yoklayıcı

export interface ProgramBundle {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
  attribs: Record<string, number>;
  dispose: () => void;
}

function compileShader(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error("WebGL shader oluşturulamadı.");
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function verifyProgramLink(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  program: WebGLProgram,
  vs: WebGLShader,
  fs: WebGLShader,
): void {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (process.env.NODE_ENV !== "production") {
      console.error("WebGL program link hatası:", gl.getProgramInfoLog(program));
      console.error("Vertex shader log:", gl.getShaderInfoLog(vs));
      console.error("Fragment shader log:", gl.getShaderInfoLog(fs));
    }
    throw new Error("WebGL shader programı bağlanamadı.");
  }
}

export async function createAsyncProgram(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
  vsSource: string,
  fsSource: string,
  uniformNames: readonly string[],
  attribNames: readonly string[],
  isCancelled: () => boolean,
): Promise<ProgramBundle> {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error("WebGL program oluşturulamadı.");
  }

  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);

  const parallelExt = gl.getExtension("KHR_parallel_shader_compile") as {
    COMPLETION_STATUS_KHR: number;
  } | null;

  if (parallelExt) {
    await new Promise<void>((resolve) => {
      let polls = 0;
      const poll = () => {
        if (isCancelled() || polls > 120) {
          resolve();
          return;
        }
        polls++;
        if (gl.getProgramParameter(program, parallelExt.COMPLETION_STATUS_KHR)) {
          resolve();
        } else {
          window.requestAnimationFrame(poll);
        }
      };
      window.requestAnimationFrame(poll);
    });
  }

  if (isCancelled()) {
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error("Program oluşturma iptal edildi.");
  }

  verifyProgramLink(gl, program, vs, fs);
  gl.detachShader(program, vs);
  gl.detachShader(program, fs);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  for (const name of uniformNames) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }

  const attribs: Record<string, number> = {};
  for (const name of attribNames) {
    attribs[name] = gl.getAttribLocation(program, name);
  }

  return {
    program,
    uniforms,
    attribs,
    dispose: () => {
      gl.deleteProgram(program);
    },
  };
}

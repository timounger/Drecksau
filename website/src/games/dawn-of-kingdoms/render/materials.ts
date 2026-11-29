/**
 * The shared materials: models coloured per vertex whose team parts take
 * the owner's colour, and the fog of war darkening everything under it.
 *
 * @module
 * @remarks
 * One fog texture (one texel per tile) is read by the ground, the water
 * and every model, so unexplored land is black, explored land dim and
 * only what is in sight fully lit - the same picture everywhere.
 */
import * as THREE from "three";

/** Uniforms shared by every material of the view. */
export type SharedUniforms = {
  readonly fog: { value: THREE.DataTexture };
  /** Map edge in tiles, to turn world positions into fog texels. */
  readonly size: { value: number };
  readonly time: { value: number };
};

/* eslint-disable @typescript-eslint/no-magic-numbers -- shader numbers:
   fog brightness levels and the vertex chunk names */

/**
 * Makes the shared uniforms with an empty fog texture.
 *
 * @param n - map edge, tiles
 * @returns the uniforms
 */
export function createUniforms(n: number): SharedUniforms {
  const data = new Uint8Array(n * n).fill(0);
  const texture = new THREE.DataTexture(
    data,
    n,
    n,
    THREE.RedFormat,
    THREE.UnsignedByteType,
  );
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return { fog: { value: texture }, size: { value: n }, time: { value: 0 } };
}

/**
 * Adds the fog of war to a material's shaders.
 *
 * @param shader - the shader being compiled
 * @param uniforms - the shared uniforms
 */
function addFog(
  shader: THREE.WebGLProgramParametersWithUniforms,
  uniforms: SharedUniforms,
): void {
  shader.uniforms.fogMap = uniforms.fog;
  shader.uniforms.mapSize = uniforms.size;
  shader.vertexShader = shader.vertexShader
    .replace(
      "#include <common>",
      "#include <common>\nvarying vec2 vFogUv;\nuniform float mapSize;",
    )
    .replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      vec4 fogWorld = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        fogWorld = instanceMatrix * fogWorld;
      #endif
      fogWorld = modelMatrix * fogWorld;
      vFogUv = fogWorld.xz / mapSize;`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace(
      "#include <common>",
      "#include <common>\nvarying vec2 vFogUv;\nuniform sampler2D fogMap;",
    )
    .replace(
      "#include <dithering_fragment>",
      `#include <dithering_fragment>
      float seen = texture2D(fogMap, vFogUv).r;
      gl_FragColor.rgb *= smoothstep(0.05, 0.45, seen) * 0.5 + smoothstep(0.6, 0.95, seen) * 0.5;`,
    );
}

/**
 * A material for models with vertex colours, team colour and fog.
 *
 * @param uniforms - the shared uniforms
 * @param transparent - for ghosts of buildings being placed
 * @returns the material
 */
export function teamMaterial(
  uniforms: SharedUniforms,
  transparent = false,
): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    transparent,
    opacity: transparent ? 0.55 : 1,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float team;")
      .replace(
        "#include <color_vertex>",
        `vColor = vec4(1.0);
        #ifdef USE_COLOR
          vColor.rgb = color.xyz;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb = mix(vColor.rgb, instanceColor.xyz, team);
        #endif`,
      );
    addFog(shader, uniforms);
  };
  return material;
}

/**
 * A plain vertex-coloured material with fog (ground, trees, props).
 *
 * @param uniforms - the shared uniforms
 * @returns the material
 */
export function groundMaterial(
  uniforms: SharedUniforms,
): THREE.MeshLambertMaterial {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <color_vertex>",
      `vColor = vec4(1.0);
      #ifdef USE_COLOR
        vColor.rgb = color.xyz;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vColor.rgb *= instanceColor.xyz;
      #endif`,
    );
    addFog(shader, uniforms);
  };
  return material;
}

/**
 * The water surface: transparent, gently moving, under the fog.
 *
 * @param uniforms - the shared uniforms
 * @param waves - true to move the surface
 * @returns the material
 */
export function waterMaterial(
  uniforms: SharedUniforms,
  waves: boolean,
): THREE.MeshPhongMaterial {
  const material = new THREE.MeshPhongMaterial({
    color: 0x3f86b0,
    transparent: true,
    opacity: 0.78,
    shininess: 80,
    specular: 0x9fc9e0,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.waveTime = uniforms.time;
    if (waves) {
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float waveTime;",
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          transformed.y += sin(position.x * 1.7 + waveTime * 1.3) * 0.03 + cos(position.z * 1.3 + waveTime) * 0.03;`,
        )
        .replace(
          "#include <beginnormal_vertex>",
          `vec3 objectNormal = normalize(vec3(-cos(position.x * 1.7 + waveTime * 1.3) * 0.05, 1.0, sin(position.z * 1.3 + waveTime) * 0.05));`,
        );
    }
    addFog(shader, uniforms);
  };
  return material;
}

/* eslint-enable @typescript-eslint/no-magic-numbers */

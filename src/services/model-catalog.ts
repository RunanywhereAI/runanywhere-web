/**
 * Model Catalog — example-app catalog seeded through the SDK's
 * `RunAnywhere.models.register` verb.
 *
 * Mirrors iOS `ModelCatalogBootstrap.registerAll()`
 * (examples/ios/RunAnywhereAI/RunAnywhereAI/Core/Services/ModelCatalogBootstrap.swift)
 * — same IDs, quantizations, and artifact hosts. Proto-message assembly (full
 * `ModelInfo`, `MultiFileArtifact`, `ExpectedModelFiles`) is delegated to the
 * SDK facade. Per AGENTS.md, example apps must not hand-construct
 * cross-cutting proto types — that is SDK business logic.
 *
 * Catalog seeding is best-effort. If the proto registry adapter is not
 * installed yet (e.g. backend WASM still loading) the SDK facade throws
 * `SDKException(BackendNotAvailable)`; we log and continue so the app shell
 * still renders.
 *
 * The catalog is organized by framework x modality, and within each section by
 * model family (small -> large). ONE quantization per model: when two rows are
 * the same model at different quants, only the smallest is kept.
 *
 * iOS entries deliberately OMITTED from the Web catalog (WASM 32-bit heap is
 * capped at 4 GB and a single ArrayBuffer download must fit in memory, so
 * multi-GB GGUFs are not practical in the browser):
 *   - llama-2-7b-chat-q4_k_m        (~4.0 GB memory)
 *   - mistral-7b-instruct-q4_k_m    (~4.0 GB memory)
 *   - qwen2.5-1.5b-instruct-q4_k_m  (~2.5 GB memory)
 *   - lfm2-350m-q8_0                (same model as lfm2-350m-q4_k_m at a bigger
 *     quant — 379 MB vs 229 MB — so the one-quantization-per-model rule drops
 *     it; the Q4_K_M row is the one kept)
 *   - lfm2.5-1.2b-instruct-q4_k_m   (~0.9 GB memory; list kept small)
 *   - lfm2-1.2b-tool-q4_k_m / -q8_0 (~0.8-1.4 GB memory)
 *   - qwen3-1.7b-q4_k_m             (~1.2 GB memory; qwen3-0.6b covers thinking demo)
 *   - llama-3.2-3b-instruct-q4_k_m  (~2.0 GB memory)
 *   - llama-3.1-nemotron-nano-8b-q4_k_m (~4.92 GB file; exceeds the 4 GiB
 *     WASM32 address space before runtime/KV-cache allocation)
 *   - qwen2-vl-2b-instruct-q4_k_m   (VLM, ~1.8 GB memory; Qwen2-VL also needs
 *     the CPU-WASM fallback on WebGPU — see AGENTS.md "Web Qwen2-VL WebGPU
 *     workaround")
 */

import {
  RunAnywhere,
  type ModelFileRegistration,
  type ModelInfo,
} from '@runanywhere/web';
import {
  InferenceFramework,
  ModelArtifactType,
  ModelCategory,
  ModelFileRole,
  ModelFormat,
} from '@runanywhere/proto-ts/model_types';
import { appLogger } from './app-logger';

/**
 * Declarative description of a single catalog entry. Promoted to a full
 * `ModelInfo` proto by the SDK's `RunAnywhere.models.register` verb — never
 * by this file. Kept as a flat shape so the catalog list reads as data.
 */
export interface CatalogEntry {
  id: string;
  name: string;
  description: string;
  category: ModelCategory;
  framework: InferenceFramework;
  format: ModelFormat;
  downloadUrl: string;
  downloadSizeBytes: number;
  memoryRequiredBytes: number;
  artifactType?: ModelArtifactType;
  contextLength?: number;
  supportsThinking?: boolean;
  supportsLora?: boolean;
  files?: readonly CatalogFileEntry[];
}

export interface CatalogFileEntry {
  url: string;
  filename: string;
  role: ModelFileRole;
  sizeBytes: number;
  isRequired?: boolean;
}

/**
 * Browser-runtime compatibility is separate from model-format compatibility:
 * a GGUF may be valid for the PrismML llama.cpp backend while still being too
 * large for the WebAssembly 32-bit address space once runtime/KV overhead is
 * included. Keep this typed so every Web consumer renders the same reason.
 */
export enum WebModelCompatibilityCode {
  WASM32_ADDRESS_SPACE = 'wasm32-address-space',
  /**
   * The engine package that runs this model failed to register this session, so
   * the model cannot load no matter how small it is or how much memory the
   * machine has. Produced by `services/engine-availability.ts`, which owns the
   * per-engine registration outcome; kept in this enum so every "why this model
   * is not actionable" reason the UI can render is one closed set.
   */
  ENGINE_UNAVAILABLE = 'engine-unavailable',
}

export type WebModelCompatibility =
  | { supported: true }
  | {
      supported: false;
      code: WebModelCompatibilityCode;
      /** Short label for the disabled action button. */
      actionLabel: string;
      reason: string;
      reference?: {
        label: string;
        url: string;
      };
    };

/** Optional runtime signals that tailor unsupported-model copy. */
export interface WebCompatibilityContext {
  /** True when `navigator.gpu.requestAdapter()` succeeded. */
  hasWebGPU?: boolean;
}

const WASM32_ADDRESS_SPACE_BYTES = 2 ** 32;
const MINIMUM_WASM_RUNTIME_HEADROOM_BYTES = 512 * 1024 * 1024;

const CATALOG: readonly CatalogEntry[] = [
  {
    id: 'qwen3.5-0.8b-q4_k_m',
    name: 'Qwen3.5 0.8B Q4_K_M',
    description: 'Latest-generation compact Qwen; smallest chat model that still follows tool syntax.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/Qwen3.5-0.8B-GGUF/resolve/main/Qwen3.5-0.8B-Q4_K_M.gguf',
    downloadSizeBytes: 532_517_120,
    memoryRequiredBytes: 900_000_000,
    contextLength: 4096,
    supportsThinking: true,
  },
  {
    id: 'qwen3.5-2b-q4_k_m',
    name: 'Qwen3.5 2B Q4_K_M',
    description: 'Mid-size Qwen3.5; the default chat model on the desktop builds.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/resolve/main/Qwen3.5-2B-Q4_K_M.gguf',
    downloadSizeBytes: 1_280_835_840,
    memoryRequiredBytes: 1_800_000_000,
    contextLength: 4096,
    supportsThinking: true,
  },
  {
    id: 'qwen3.5-4b-q4_k_m',
    name: 'Qwen3.5 4B Q4_K_M',
    description: 'Largest Qwen3.5 that still clears the 4 GiB WASM32 address space.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/main/Qwen3.5-4B-Q4_K_M.gguf',
    downloadSizeBytes: 2_740_937_888,
    memoryRequiredBytes: 3_200_000_000,
    contextLength: 4096,
    supportsThinking: true,
  },

  // --- Granite 4.1 (IBM) ---
  {
    id: 'granite-4.1-3b-q4_k_m',
    name: 'IBM Granite 4.1 3B Q4_K_M',
    description: 'Apache-2.0 instruction model tuned for retrieval and tool use.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/granite-4.1-3b-GGUF/resolve/main/granite-4.1-3b-Q4_K_M.gguf',
    downloadSizeBytes: 2_099_502_400,
    memoryRequiredBytes: 2_600_000_000,
    contextLength: 4096,
  },

  // --- Gemma 4 (Google DeepMind) ---
  // E2B only. The E4B weights are 4.98 GB, which cannot fit the WASM32 address
  // space no matter how much RAM the machine has.
  {
    id: 'gemma-4-e2b-it-q4_k_m',
    name: 'Gemma 4 E2B IT Q4_K_M',
    description: 'Multimodal-capable Gemma 4 in its smallest instruction-tuned size.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/gemma-4-E2B-it-GGUF/resolve/main/gemma-4-E2B-it-Q4_K_M.gguf',
    downloadSizeBytes: 3_106_738_272,
    memoryRequiredBytes: 3_400_000_000,
    contextLength: 4096,
  },

  // --- LFM2 / LFM2.5 (Liquid AI) ---
  {
    // iOS parity: ModelCatalogBootstrap.swift:84-95. Q4_K_M, not the
    // fractionally smaller Q4_0 (153 MB vs 149 MB): 4 MB buys K-quant mixed
    // precision on the attention/embedding tensors, and Q4_K_M is the
    // quantization every other GGUF row in this catalog uses.
    id: 'lfm2.5-230m-q4_k_m',
    name: 'LiquidAI LFM2.5 230M Q4_K_M',
    description: 'LiquidAI LFM2.5 — smallest llama.cpp LLM in this catalog.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM2.5-230M-GGUF/resolve/main/LFM2.5-230M-Q4_K_M.gguf',
    // Exact Content-Length of the LFS object.
    downloadSizeBytes: 153_406_304,
    memoryRequiredBytes: 190_000_000,
    contextLength: 2048,
  },

  // --- Nemotron (NVIDIA) ---
  {
    // Exact P0 NVIDIA checkpoint. Both Web llama.cpp variants use the
    // PrismML fork pinned in sdk/runanywhere-commons/VERSIONS; that pin owns
    // the `nemotron` architecture loader and Q4_K_M kernels. The immutable
    // Hub revision and exact LFS byte count keep the browser memory gate
    // deterministic. NOTE: this ~2.7 GB download plus its ~3.25 GB runtime
    // footprint (+512 MiB headroom) exceeds the WASM32 4 GiB address space, so
    // webModelCompatibility returns supported:false and the picker gates it —
    // it is listed for reference/native parity, not runnable in-browser.
    id: 'nemotron-mini-4b-instruct-q4_k_m',
    name: 'NVIDIA Nemotron Mini 4B Instruct Q4_K_M',
    description:
      'NVIDIA instruction LLM (llama.cpp). Listed for reference — its memory footprint exceeds the browser WASM32 4 GiB limit, so it cannot load in-browser (use a native app).',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/bartowski/Nemotron-Mini-4B-Instruct-GGUF/resolve/fb49cde090c86092d89905bea2ffc41c23c2615e/Nemotron-Mini-4B-Instruct-Q4_K_M.gguf',
    downloadSizeBytes: 2_697_387_072,
    memoryRequiredBytes: 3_250_000_000,
    contextLength: 4096,
  },

  // --- PrismML Bonsai (1-bit Q1_0) ---
  // Official lineup is 1.7B / 4B / 8B / 27B (there is no separate 1B GGUF).
  // PrismML Bonsai family at 1.125-bit (custom Q1_0 quant, qwen3_5
  // GatedDeltaNet arch). Needs the PrismML llama.cpp fork pinned in
  // sdk/runanywhere-commons/VERSIONS — stock upstream cannot load it. The
  // 1.7B / 4B / 8B sizes comfortably clear the WASM 4 GB heap gate with
  // runtime/KV headroom to spare, so they are normal, fully-usable in-browser
  // entries; only the 27B flagship is gated (see its entry below).
  {
    id: 'bonsai-1.7b-q1_0',
    name: 'PrismML Bonsai 1.7B 1-bit Q1_0',
    description:
      'PrismML Bonsai 1-bit (Q1_0) — smallest in-browser size (~248 MB). Fast chat.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/prism-ml/Bonsai-1.7B-gguf/resolve/main/Bonsai-1.7B-Q1_0.gguf',
    downloadSizeBytes: 248_302_272,
    memoryRequiredBytes: 350_000_000,
    contextLength: 4096,
    // Wrote no reasoning when tested, and has no thinking switch.
  },
  {
    id: 'bonsai-4b-q1_0',
    name: 'PrismML Bonsai 4B 1-bit Q1_0',
    description:
      'PrismML Bonsai 1-bit (Q1_0) — balanced quality/size for the browser (~572 MB).',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/prism-ml/Bonsai-4B-gguf/resolve/main/Bonsai-4B-Q1_0.gguf',
    downloadSizeBytes: 572_270_624,
    memoryRequiredBytes: 700_000_000,
    contextLength: 4096,
    // Wrote no reasoning when tested, and has no thinking switch.
  },
  {
    id: 'bonsai-8b-q1_0',
    name: 'PrismML Bonsai 8B 1-bit Q1_0',
    description:
      'PrismML Bonsai 1-bit (Q1_0) — larger reasoning model that still fits in-browser (~1.2 GB).',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/prism-ml/Bonsai-8B-gguf/resolve/main/Bonsai-8B-Q1_0.gguf',
    downloadSizeBytes: 1_158_654_496,
    memoryRequiredBytes: 1_400_000_000,
    contextLength: 4096,
    // Always thinks and has no switch for it, so it does not claim one.
  },
  {
    // EXPERIMENTAL flagship size. Download/load are gated by
    // `webModelCompatibility`: even with WebGPU, this app's llama.cpp path
    // must stage the full GGUF in a 4 GiB WASM32 heap before GPU upload, and
    // at ~3.8 GB the artifact sits at the WASM 4 GB heap ceiling and cannot
    // leave the minimum runtime/KV-cache headroom this llama.cpp path
    // requires. The catalog keeps the entry visible for cross-platform
    // discovery, while `webModelCompatibility` prevents Web download/load and
    // points users to a native app. PrismML's own browser demo ("Bonsai 27B
    // WebGPU Kernels" HF Space) uses a separate custom kernel stack, not this
    // WASM llama.cpp path.
    id: 'bonsai-27b-q1_0',
    name: 'PrismML Bonsai 27B 1-bit Q1_0 (Experimental)',
    description:
      'PrismML Bonsai 1-bit flagship (~3.8 GB). Too large for this web app\'s WASM heap — see the in-picker reason for WebGPU details.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/prism-ml/Bonsai-27B-gguf/resolve/main/Bonsai-27B-Q1_0.gguf',
    downloadSizeBytes: 3_803_452_480,
    memoryRequiredBytes: 4_000_000_000,
    contextLength: 4096,
    supportsThinking: true,
  },

  // ---------- VLM (llama.cpp, multimodal) ----------

  // --- SmolVLM (HuggingFaceTB) ---
  {
    // Web-only entry (not in the iOS catalog): smallest available VLM, kept
    // for WASM memory headroom on low-RAM devices and quick demo turnaround.
    id: 'smolvlm2-256m-video-instruct-q8_0',
    name: 'SmolVLM2 256M Video Instruct Q8_0',
    description: 'Small vision-language model with primary GGUF and mmproj sidecar.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/ggml-org/SmolVLM2-256M-Video-Instruct-GGUF/resolve/main/SmolVLM2-256M-Video-Instruct-Q8_0.gguf',
    downloadSizeBytes: 278_828_032,
    memoryRequiredBytes: 420_000_000,
    contextLength: 2048,
    files: [
      {
        url: 'https://huggingface.co/ggml-org/SmolVLM2-256M-Video-Instruct-GGUF/resolve/main/SmolVLM2-256M-Video-Instruct-Q8_0.gguf',
        filename: 'SmolVLM2-256M-Video-Instruct-Q8_0.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 175_056_352,
      },
      {
        url: 'https://huggingface.co/ggml-org/SmolVLM2-256M-Video-Instruct-GGUF/resolve/main/mmproj-SmolVLM2-256M-Video-Instruct-Q8_0.gguf',
        filename: 'mmproj-SmolVLM2-256M-Video-Instruct-Q8_0.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 103_771_680,
      },
    ],
  },
  {
    // Preserve the iOS catalog ID while using the browser-CORS-compatible
    // RunAnywhere Hugging Face bundle. The Web artifact is represented as the
    // two native llama.cpp inputs instead of the GitHub tarball used by iOS.
    id: 'smolvlm-500m-instruct-q8_0',
    name: 'SmolVLM 500M Instruct',
    description: 'SmolVLM 500M vision-language model with primary GGUF and mmproj sidecar.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/runanywhere/SmolVLM-500M-Instruct-GGUF/resolve/main/SmolVLM-500M-Instruct-Q8_0.gguf',
    downloadSizeBytes: 636_275_712,
    memoryRequiredBytes: 720_000_000,
    contextLength: 2048,
    files: [
      {
        url: 'https://huggingface.co/runanywhere/SmolVLM-500M-Instruct-GGUF/resolve/main/SmolVLM-500M-Instruct-Q8_0.gguf',
        filename: 'SmolVLM-500M-Instruct-Q8_0.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 436_806_912,
      },
      {
        url: 'https://huggingface.co/runanywhere/SmolVLM-500M-Instruct-GGUF/resolve/main/mmproj-SmolVLM-500M-Instruct-f16.gguf',
        filename: 'mmproj-SmolVLM-500M-Instruct-f16.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 199_468_800,
      },
    ],
  },
  {
    // LiquidAI's LFM2.5-VL 3B — the vision-language sibling of the LFM2.5 text
    // rows above, and the largest VLM Liquid publishes as GGUF. Listed for
    // cross-platform discovery and gated exactly like
    // `nemotron-mini-4b-instruct-q4_k_m` above: the smallest publishable pair
    // upstream ships (Q4_K_M primary 1.674 GB + Q8_0 mmproj 0.583 GB =
    // 2.258 GB) is staged in MEMFS and then loaded again with use_mmap=false,
    // so the simultaneous footprint clears 4.5 GB and cannot fit the WASM32
    // 4 GiB address space. `webModelCompatibility` therefore returns
    // supported:false and the picker disables download and load. Dropping to
    // the Q4_0 primary (1.594 GB) does not change that verdict, so there is no
    // smaller quantization worth listing instead. The upstream
    // LFM2.5-VL-3B-MLX-4bit sibling is deliberately absent: MLX is
    // Apple-silicon-native and has no browser runtime at all. Immutable Hub
    // revision plus exact LFS byte counts keep the memory gate deterministic.
    id: 'lfm2.5-vl-3b-q4_k_m',
    name: 'LiquidAI LFM2.5-VL 3B Q4_K_M',
    description:
      'LiquidAI LFM2.5-VL vision-language model (primary GGUF + mmproj sidecar). Listed for reference — its memory footprint exceeds the browser WASM32 4 GiB limit, so it cannot load in-browser (use a native app).',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM2.5-VL-3B-GGUF/resolve/3e0e828198e2abb75a957ad823f5d691c13f0f28/LFM2.5-VL-3B-Q4_K_M.gguf',
    downloadSizeBytes: 2_257_563_360,
    memoryRequiredBytes: 2_800_000_000,
    contextLength: 4096,
    files: [
      {
        url: 'https://huggingface.co/LiquidAI/LFM2.5-VL-3B-GGUF/resolve/3e0e828198e2abb75a957ad823f5d691c13f0f28/LFM2.5-VL-3B-Q4_K_M.gguf',
        filename: 'LFM2.5-VL-3B-Q4_K_M.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 1_674_454_240,
      },
      {
        url: 'https://huggingface.co/LiquidAI/LFM2.5-VL-3B-GGUF/resolve/3e0e828198e2abb75a957ad823f5d691c13f0f28/mmproj-LFM2.5-VL-3B-Q8_0.gguf',
        filename: 'mmproj-LFM2.5-VL-3B-Q8_0.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 583_109_120,
      },
    ],
  },

  // --- Added from the verified model list; oversized rows stay catalogued and
  //     are gated by webModelCompatibility rather than hidden. ---
  {
    id: 'lfm2.5-1.2b-instruct-q4_k_m',
    name: 'LFM2.5 1.2B Instruct Q4_K_M',
    description: 'Liquid AI LFM2.5, 1.2B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM2.5-1.2B-Instruct-GGUF/resolve/main/LFM2.5-1.2B-Instruct-Q4_K_M.gguf',
    downloadSizeBytes: 730_895_168,
    memoryRequiredBytes: 891_692_104,
    contextLength: 4096,
  },
  {
    id: 'lfm2.5-1.2b-thinking-q4_k_m',
    name: 'LFM2.5 1.2B Thinking Q4_K_M',
    description: 'Liquid AI LFM2.5, 1.2B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM2.5-1.2B-Thinking-GGUF/resolve/main/LFM2.5-1.2B-Thinking-Q4_K_M.gguf',
    downloadSizeBytes: 730_895_360,
    memoryRequiredBytes: 891_692_339,
    contextLength: 4096,
    // Always thinks and has no switch for it, so it does not claim one.
  },
  {
    id: 'lfm2.5-2.6b-q4_k_m',
    name: 'LFM2.5 2.6B Q4_K_M',
    description: 'Liquid AI LFM2.5, 2.6B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM2.5-2.6B-GGUF/resolve/main/LFM2.5-2.6B-Q4_K_M.gguf',
    downloadSizeBytes: 1_674_455_040,
    memoryRequiredBytes: 2_042_835_148,
    contextLength: 4096,
    // Always thinks and has no switch for it, so it does not claim one.
  },
  {
    id: 'gemma-4-e4b-it-q4_k_m',
    name: 'Gemma 4 E4B IT Q4_K_M',
    description: 'Google Gemma 4, E4B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/gemma-4-E4B-it-GGUF/resolve/main/gemma-4-E4B-it-Q4_K_M.gguf',
    downloadSizeBytes: 4_977_171_584,
    memoryRequiredBytes: 6_072_149_332,
    contextLength: 4096,
  },
  {
    id: 'granite-4.1-8b-q4_k_m',
    name: 'IBM Granite 4.1 8B Q4_K_M',
    description: 'IBM Granite 4.1, 8B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/granite-4.1-8b-GGUF/resolve/main/granite-4.1-8b-Q4_K_M.gguf',
    downloadSizeBytes: 5_347_915_136,
    memoryRequiredBytes: 6_524_456_465,
    contextLength: 4096,
  },
  {
    id: 'qwen3.5-9b-q4_k_m',
    name: 'Qwen3.5 9B Q4_K_M',
    description: 'Alibaba Qwen3.5, 9B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/resolve/main/Qwen3.5-9B-Q4_K_M.gguf',
    downloadSizeBytes: 5_680_522_464,
    memoryRequiredBytes: 6_930_237_406,
    contextLength: 4096,
    supportsThinking: true,
  },
  {
    id: 'gemma-4-12b-it-q4_k_m',
    name: 'Gemma 4 12B IT Q4_K_M',
    description: 'Google Gemma 4, 12B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/gemma-4-12b-it-GGUF/resolve/main/gemma-4-12b-it-Q4_K_M.gguf',
    downloadSizeBytes: 7_121_861_440,
    memoryRequiredBytes: 8_688_670_956,
    contextLength: 4096,
  },
  {
    id: 'maple-preview-tq1_0',
    name: 'Maple Preview 20B-A1B TQ1_0 (1-bit)',
    description: 'Deepgrove Maple, 20B-A1B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/deepgrove/maple-preview-GGUF/resolve/main/maple-preview-TQ1_0-head-Q4_K.gguf',
    downloadSizeBytes: 4_984_016_416,
    memoryRequiredBytes: 6_080_500_027,
    contextLength: 4096,
    supportsThinking: true,
  },
  {
    id: 'qwen3.8-27b-q4_k_m',
    name: 'Qwen3.8 27B UD-Q4_K_M',
    description: 'Alibaba Qwen3.8, 27B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/Qwen3.8-27B-GGUF/resolve/main/Qwen3.8-27B-UD-Q4_K_M.gguf',
    downloadSizeBytes: 16_464_440_224,
    memoryRequiredBytes: 20_086_617_073,
    contextLength: 4096,
    supportsThinking: true,
  },
  {
    id: 'gemma-4-26b-a4b-it-q4_k_m',
    name: 'Gemma 4 26B-A4B IT Q4_K_M',
    description: 'Google Gemma 4, 26B-A4B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/gemma-4-26B-A4B-it-GGUF/resolve/main/gemma-4-26B-A4B-it-UD-Q4_K_M.gguf',
    downloadSizeBytes: 16_947_541_728,
    memoryRequiredBytes: 20_676_000_908,
    contextLength: 4096,
  },
  {
    id: 'granite-4.1-30b-q4_k_m',
    name: 'IBM Granite 4.1 30B Q4_K_M',
    description: 'IBM Granite 4.1, 30B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/granite-4.1-30b-GGUF/resolve/main/granite-4.1-30b-Q4_K_M.gguf',
    downloadSizeBytes: 17_490_241_472,
    memoryRequiredBytes: 21_338_094_595,
    contextLength: 4096,
  },
  {
    id: 'gemma-4-31b-it-q4_k_m',
    name: 'Gemma 4 31B IT Q4_K_M',
    description: 'Google Gemma 4, 31B parameters.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/gemma-4-31b-it-GGUF/resolve/main/gemma-4-31B-it-Q4_K_M.gguf',
    downloadSizeBytes: 18_323_733_440,
    memoryRequiredBytes: 22_354_954_796,
    contextLength: 4096,
  },
  {
    id: 'lfm2.5-vl-1.6b-q4_k_m',
    name: 'LFM2.5 VL 1.6B Q4_K_M',
    description: 'Liquid AI LFM2.5, 1.6B parameters.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM2.5-VL-1.6B-GGUF/resolve/main/LFM2.5-VL-1.6B-Q4_K_M.gguf',
    downloadSizeBytes: 730_896_256,
    memoryRequiredBytes: 891_693_432,
    contextLength: 4096,
    files: [
      {
        url: 'https://huggingface.co/LiquidAI/LFM2.5-VL-1.6B-GGUF/resolve/main/LFM2.5-VL-1.6B-Q4_K_M.gguf',
        filename: 'LFM2.5-VL-1.6B-Q4_K_M.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 730_896_256,
      },
      {
        url: 'https://huggingface.co/LiquidAI/LFM2.5-VL-1.6B-GGUF/resolve/main/mmproj-LFM2.5-VL-1.6b-BF16.gguf',
        filename: 'mmproj-LFM2.5-VL-1.6b-BF16.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 855_763_328,
      },
    ],
  },
  {
    id: 'gemma-4-e2b-it-vision-q4_0',
    name: 'Gemma 4 E2B Vision Q4_0',
    description: 'Google Gemma 4, E2B parameters.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/ggml-org/gemma-4-E2B-it-GGUF/resolve/main/gemma-4-E2B-it-Q4_0.gguf',
    downloadSizeBytes: 2_841_481_184,
    memoryRequiredBytes: 3_466_607_044,
    contextLength: 4096,
    files: [
      {
        url: 'https://huggingface.co/ggml-org/gemma-4-E2B-it-GGUF/resolve/main/gemma-4-E2B-it-Q4_0.gguf',
        filename: 'gemma-4-E2B-it-Q4_0.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 2_841_481_184,
      },
      {
        url: 'https://huggingface.co/ggml-org/gemma-4-E2B-it-GGUF/resolve/main/mmproj-gemma-4-E2B-it-BF16.gguf',
        filename: 'mmproj-gemma-4-E2B-it-BF16.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 986_833_664,
      },
    ],
  },
  {
    id: 'gemma-4-e4b-it-vision-q4_0',
    name: 'Gemma 4 E4B Vision Q4_0',
    description: 'Google Gemma 4, E4B parameters.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/ggml-org/gemma-4-E4B-it-GGUF/resolve/main/gemma-4-E4B-it-Q4_0.gguf',
    downloadSizeBytes: 4_590_807_392,
    memoryRequiredBytes: 5_600_785_018,
    contextLength: 4096,
    files: [
      {
        url: 'https://huggingface.co/ggml-org/gemma-4-E4B-it-GGUF/resolve/main/gemma-4-E4B-it-Q4_0.gguf',
        filename: 'gemma-4-E4B-it-Q4_0.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 4_590_807_392,
      },
      {
        url: 'https://huggingface.co/ggml-org/gemma-4-E4B-it-GGUF/resolve/main/mmproj-gemma-4-E4B-it-BF16.gguf',
        filename: 'mmproj-gemma-4-E4B-it-BF16.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 991_552_256,
      },
    ],
  },
  {
    id: 'muse-glimmer-30b-q4_k_xl',
    name: 'Muse Glimmer 30B UD-Q4_K_XL',
    description: 'Meta Muse Glimmer, 30B parameters.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/Muse-Glimmer-30B-GGUF/resolve/main/Muse-Glimmer-30B-UD-Q4_K_XL.gguf',
    downloadSizeBytes: 15_878_222_368,
    memoryRequiredBytes: 19_371_431_288,
    contextLength: 4096,
    files: [
      {
        url: 'https://huggingface.co/unsloth/Muse-Glimmer-30B-GGUF/resolve/main/Muse-Glimmer-30B-UD-Q4_K_XL.gguf',
        filename: 'Muse-Glimmer-30B-UD-Q4_K_XL.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 15_878_222_368,
      },
      {
        url: 'https://huggingface.co/unsloth/Muse-Glimmer-30B-GGUF/resolve/main/mmproj-Muse-Glimmer-30B-BF16.gguf',
        filename: 'mmproj-Muse-Glimmer-30B-BF16.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 3_849_173_728,
      },
    ],
  },

  // --- Added December 2026. These need the llama.cpp engine of an SDK release after 0.20.38. ---
  {
    id: 'lfm2.5-350m-q4_k_m',
    name: 'LiquidAI LFM2.5 350M Q4_K_M',
    description: 'Small and quick chat model from Liquid AI.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM2.5-350M-GGUF/resolve/657e078c94084481950a2d555a941481f715536b/LFM2.5-350M-Q4_K_M.gguf',
    downloadSizeBytes: 229_312_224,
    memoryRequiredBytes: 500_000_000,
    contextLength: 4096,
  },
  {
    id: 'lfm2.5-1.2b-jp-202606-q4_k_m',
    name: 'LiquidAI LFM2.5 1.2B Japanese Q4_K_M',
    description: 'Liquid AI chat model tuned for Japanese.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM2.5-1.2B-JP-202606-GGUF/resolve/448ba3f7d408c2f5c32cec8038612f7c1ed9f054/LFM2.5-1.2B-JP-202606-Q4_K_M.gguf',
    downloadSizeBytes: 730_894_624,
    memoryRequiredBytes: 1_000_000_000,
    contextLength: 4096,
  },
  {
    id: 'lfm3-1.7b-q4_k_m',
    name: 'LiquidAI LFM3 1.7B Q4_K_M',
    description: 'Newest small reasoning model from Liquid AI.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM3-1.7B-GGUF/resolve/cd0c74c575b5c416f3011b5b4c298077f26ca8c2/LFM3-1.7B-Q4_K_M.gguf',
    downloadSizeBytes: 1_099_627_808,
    memoryRequiredBytes: 1_400_000_000,
    contextLength: 4096,
    supportsThinking: true,
  },
  {
    id: 'ternary-bonsai-2-2b-q2_0',
    name: 'PrismML Bonsai 2 2B Q2_0',
    description: 'Qwen3.5 2B with ternary weights, in about half a gigabyte.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/prism-ml/Ternary-Bonsai-2-2B-gguf/resolve/a6032a5089ac27e96be3a80c7b42d1ad0bd89887/Ternary-Bonsai-2-2B-Q2_0.gguf',
    downloadSizeBytes: 546_689_504,
    memoryRequiredBytes: 950_000_000,
    contextLength: 4096,
    supportsThinking: true,
  },
  {
    id: 'ternary-bonsai-2-4b-q2_0',
    name: 'PrismML Bonsai 2 4B Q2_0',
    description: 'Qwen3.5 4B with ternary weights.',
    category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/prism-ml/Ternary-Bonsai-2-4B-gguf/resolve/50ebba61be85e5be07e8083db468ace0fc1bac43/Ternary-Bonsai-2-4B-Q2_0.gguf',
    downloadSizeBytes: 1_212_103_520,
    memoryRequiredBytes: 1_700_000_000,
    contextLength: 4096,
    supportsThinking: true,
  },
  {
    id: 'qwen3.5-0.8b-vl-q4_0',
    name: 'Qwen3.5 0.8B with images Q4_0',
    description: 'Smallest Qwen3.5 that reads images.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/ggml-org/Qwen3.5-0.8B-GGUF/resolve/1c0b5292de5ccd62235595d1557c0d70d46c3d9d/Qwen3.5-0.8B-Q4_0.gguf',
    downloadSizeBytes: 770_382_400,
    memoryRequiredBytes: 1_250_000_000,
    contextLength: 4096,
    files: [
      {
        url: 'https://huggingface.co/ggml-org/Qwen3.5-0.8B-GGUF/resolve/1c0b5292de5ccd62235595d1557c0d70d46c3d9d/Qwen3.5-0.8B-Q4_0.gguf',
        filename: 'Qwen3.5-0.8B-Q4_0.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 563_036_064,
      },
      {
        url: 'https://huggingface.co/ggml-org/Qwen3.5-0.8B-GGUF/resolve/1c0b5292de5ccd62235595d1557c0d70d46c3d9d/mmproj-Qwen3.5-0.8B-BF16.gguf',
        filename: 'mmproj-Qwen3.5-0.8B-BF16.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 207_346_336,
      },
    ],
  },
  {
    id: 'ternary-bonsai-2-2b-vl-q2_0',
    name: 'PrismML Bonsai 2 2B with images Q2_0',
    description: 'Ternary Qwen3.5 2B that reads images.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/prism-ml/Ternary-Bonsai-2-2B-gguf/resolve/a6032a5089ac27e96be3a80c7b42d1ad0bd89887/Ternary-Bonsai-2-2B-Q2_0.gguf',
    downloadSizeBytes: 1_218_062_336,
    memoryRequiredBytes: 1_700_000_000,
    contextLength: 4096,
    files: [
      {
        url: 'https://huggingface.co/prism-ml/Ternary-Bonsai-2-2B-gguf/resolve/a6032a5089ac27e96be3a80c7b42d1ad0bd89887/Ternary-Bonsai-2-2B-Q2_0.gguf',
        filename: 'Ternary-Bonsai-2-2B-Q2_0.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 546_689_504,
      },
      {
        url: 'https://huggingface.co/prism-ml/Ternary-Bonsai-2-2B-gguf/resolve/a6032a5089ac27e96be3a80c7b42d1ad0bd89887/Ternary-Bonsai-2-2B-mmproj-BF16.gguf',
        filename: 'Ternary-Bonsai-2-2B-mmproj-BF16.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 671_372_832,
      },
    ],
  },
  {
    id: 'lfm2.5-vl-450m-q4_k_m',
    name: 'LiquidAI LFM2.5-VL 450M Q4_K_M',
    description: 'Smallest Liquid AI model that reads images.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM2.5-VL-450M-GGUF/resolve/1abed04b6fe71314d8c446a1371c03d7c332266d/LFM2.5-VL-450M-Q4_K_M.gguf',
    downloadSizeBytes: 419_619_232,
    memoryRequiredBytes: 700_000_000,
    contextLength: 4096,
    files: [
      {
        url: 'https://huggingface.co/LiquidAI/LFM2.5-VL-450M-GGUF/resolve/1abed04b6fe71314d8c446a1371c03d7c332266d/LFM2.5-VL-450M-Q4_K_M.gguf',
        filename: 'LFM2.5-VL-450M-Q4_K_M.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 229_313_568,
      },
      {
        url: 'https://huggingface.co/LiquidAI/LFM2.5-VL-450M-GGUF/resolve/1abed04b6fe71314d8c446a1371c03d7c332266d/mmproj-LFM2.5-VL-450m-BF16.gguf',
        filename: 'mmproj-LFM2.5-VL-450m-BF16.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 190_305_664,
      },
    ],
  },
  {
    id: 'lfm3-vl-2b-q4_k_m',
    name: 'LiquidAI LFM3-VL 2B Q4_K_M',
    description: 'Newest Liquid AI model that reads images.',
    category: ModelCategory.MODEL_CATEGORY_MULTIMODAL,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/LiquidAI/LFM3-VL-2B-GGUF/resolve/1add221a5ea6c047fcf1eaaf2d247939d7cf8849/LFM3-VL-2B-Q4_K_M.gguf',
    downloadSizeBytes: 1_478_623_840,
    memoryRequiredBytes: 1_900_000_000,
    contextLength: 4096,
    files: [
      {
        url: 'https://huggingface.co/LiquidAI/LFM3-VL-2B-GGUF/resolve/1add221a5ea6c047fcf1eaaf2d247939d7cf8849/LFM3-VL-2B-Q4_K_M.gguf',
        filename: 'LFM3-VL-2B-Q4_K_M.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 1_099_627_808,
      },
      {
        url: 'https://huggingface.co/LiquidAI/LFM3-VL-2B-GGUF/resolve/1add221a5ea6c047fcf1eaaf2d247939d7cf8849/mmproj-LFM3-VL-2B-BF16.gguf',
        filename: 'mmproj-LFM3-VL-2B-BF16.gguf',
        role: ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR,
        sizeBytes: 378_996_032,
      },
    ],
  },

  // ---------- STT (Sherpa-ONNX) ----------

  // --- Nemotron (NVIDIA) ---
  {
    id: 'sherpa-nemotron-3.5-asr-streaming-0.6b-560ms-int8',
    name: 'NVIDIA Nemotron 3.5 ASR Streaming 0.6B INT8 (Sherpa-ONNX)',
    description:
      'Exact multilingual 560 ms streaming transducer (~682 MB download). '
      + 'Runs on CPU WASM in the browser (Speech: CPU · worker); large online '
      + 'transducers are slower than Whisper Tiny / Canary on Web.',
    category: ModelCategory.MODEL_CATEGORY_SPEECH_RECOGNITION,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_SHERPA,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/csukuangfj2/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-560ms-int8-2026-06-11/resolve/ab43d895f5985b1bbab8b6eac8607fcdc05343f3/encoder.int8.onnx',
    downloadSizeBytes: 682_215_356,
    memoryRequiredBytes: 900_000_000,
    files: [
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-560ms-int8-2026-06-11/resolve/ab43d895f5985b1bbab8b6eac8607fcdc05343f3/encoder.int8.onnx', filename: 'encoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL, sizeBytes: 657_601_403 },
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-560ms-int8-2026-06-11/resolve/ab43d895f5985b1bbab8b6eac8607fcdc05343f3/decoder.int8.onnx', filename: 'decoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 14_978_075 },
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-560ms-int8-2026-06-11/resolve/ab43d895f5985b1bbab8b6eac8607fcdc05343f3/joiner.int8.onnx', filename: 'joiner.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 9_504_438 },
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-nemotron-3.5-asr-streaming-0.6b-560ms-int8-2026-06-11/resolve/ab43d895f5985b1bbab8b6eac8607fcdc05343f3/tokens.txt', filename: 'tokens.txt', role: ModelFileRole.MODEL_FILE_ROLE_TOKENIZER, sizeBytes: 131_440 },
    ],
  },

  // --- Canary (NVIDIA) ---
  {
    id: 'sherpa-nemo-canary-180m-flash-int8',
    name: 'NVIDIA Canary 180M Flash INT8 (Sherpa-ONNX)',
    description: 'Exact multilingual Canary offline ASR bundle (en/es/de/fr).',
    category: ModelCategory.MODEL_CATEGORY_SPEECH_RECOGNITION,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_SHERPA,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-canary-180m-flash-en-es-de-fr-int8/resolve/9077164e0d3dd1d5353743e89ceaa1d3a770838c/encoder.int8.onnx',
    downloadSizeBytes: 207_170_046,
    memoryRequiredBytes: 300_000_000,
    files: [
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-canary-180m-flash-en-es-de-fr-int8/resolve/9077164e0d3dd1d5353743e89ceaa1d3a770838c/encoder.int8.onnx', filename: 'encoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL, sizeBytes: 132_678_643 },
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-canary-180m-flash-en-es-de-fr-int8/resolve/9077164e0d3dd1d5353743e89ceaa1d3a770838c/decoder.int8.onnx', filename: 'decoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 74_437_848 },
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-canary-180m-flash-en-es-de-fr-int8/resolve/9077164e0d3dd1d5353743e89ceaa1d3a770838c/tokens.txt', filename: 'tokens.txt', role: ModelFileRole.MODEL_FILE_ROLE_TOKENIZER, sizeBytes: 53_555 },
    ],
  },

  // --- Parakeet (NVIDIA) ---
  {
    id: 'sherpa-nemo-parakeet-tdt-0.6b-v2-int8',
    name: 'NVIDIA Parakeet TDT 0.6B v2 INT8 (Sherpa-ONNX)',
    description: 'Exact NVIDIA Parakeet TDT v2 offline transducer bundle.',
    category: ModelCategory.MODEL_CATEGORY_SPEECH_RECOGNITION,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_SHERPA,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/resolve/1ab9323565ddb038682214b292f588070a538ce2/encoder.int8.onnx',
    downloadSizeBytes: 661_190_513,
    memoryRequiredBytes: 850_000_000,
    files: [
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/resolve/1ab9323565ddb038682214b292f588070a538ce2/encoder.int8.onnx', filename: 'encoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL, sizeBytes: 652_184_296 },
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/resolve/1ab9323565ddb038682214b292f588070a538ce2/decoder.int8.onnx', filename: 'decoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 7_257_753 },
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/resolve/1ab9323565ddb038682214b292f588070a538ce2/joiner.int8.onnx', filename: 'joiner.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 1_739_080 },
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8/resolve/1ab9323565ddb038682214b292f588070a538ce2/tokens.txt', filename: 'tokens.txt', role: ModelFileRole.MODEL_FILE_ROLE_TOKENIZER, sizeBytes: 9_384 },
    ],
  },
  {
    id: 'sherpa-nemo-parakeet-tdt-0.6b-v3-int8',
    name: 'NVIDIA Parakeet TDT 0.6B v3 INT8 (Sherpa-ONNX)',
    description: 'Exact NVIDIA Parakeet TDT v3 offline transducer bundle.',
    category: ModelCategory.MODEL_CATEGORY_SPEECH_RECOGNITION,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_SHERPA,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/resolve/2bda32ec70b097a55adaa07d9a7173915b43cc78/encoder.int8.onnx',
    downloadSizeBytes: 670_478_772,
    memoryRequiredBytes: 860_000_000,
    files: [
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/resolve/2bda32ec70b097a55adaa07d9a7173915b43cc78/encoder.int8.onnx', filename: 'encoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL, sizeBytes: 652_184_281 },
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/resolve/2bda32ec70b097a55adaa07d9a7173915b43cc78/decoder.int8.onnx', filename: 'decoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 11_845_275 },
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/resolve/2bda32ec70b097a55adaa07d9a7173915b43cc78/joiner.int8.onnx', filename: 'joiner.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 6_355_277 },
      { url: 'https://huggingface.co/csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/resolve/2bda32ec70b097a55adaa07d9a7173915b43cc78/tokens.txt', filename: 'tokens.txt', role: ModelFileRole.MODEL_FILE_ROLE_TOKENIZER, sizeBytes: 93_939 },
    ],
  },

  // --- Whisper (OpenAI) ---
  {
    // Preserve iOS catalog parity while using RunAnywhere's browser-CORS-
    // compatible Hugging Face mirror. Size is the exact LFS object length.
    id: 'sherpa-onnx-whisper-tiny.en',
    name: 'Sherpa Whisper Tiny (ONNX)',
    description: 'English speech-to-text via sherpa-onnx.',
    category: ModelCategory.MODEL_CATEGORY_SPEECH_RECOGNITION,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_SHERPA,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/runanywhere/sherpa-onnx-whisper-tiny.en/resolve/main/sherpa-onnx-whisper-tiny.en.tar.gz',
    downloadSizeBytes: 152_777_070,
    memoryRequiredBytes: 180_000_000,
    artifactType: ModelArtifactType.MODEL_ARTIFACT_TYPE_TAR_GZ_ARCHIVE,
  },

  // ---------- TTS (Sherpa-ONNX Piper VITS) ----------

  // --- Piper VITS (Rhasspy) ---
  {
    // Preserve iOS catalog parity while using RunAnywhere's browser-CORS-
    // compatible Hugging Face mirror. Size is the exact LFS object length.
    id: 'vits-piper-en_US-lessac-medium',
    name: 'Piper TTS (US English - Medium)',
    description: 'Piper VITS text-to-speech, medium quality.',
    category: ModelCategory.MODEL_CATEGORY_SPEECH_SYNTHESIS,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_SHERPA,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/runanywhere/vits-piper-en_US-lessac-medium/resolve/main/vits-piper-en_US-lessac-medium.tar.gz',
    downloadSizeBytes: 67_389_394,
    memoryRequiredBytes: 90_000_000,
    artifactType: ModelArtifactType.MODEL_ARTIFACT_TYPE_TAR_GZ_ARCHIVE,
  },
  {
    // iOS parity: ModelCatalogBootstrap.swift:197-206
    id: 'vits-piper-en_GB-alba-medium',
    name: 'Piper TTS (British English)',
    description: 'Piper VITS text-to-speech, British English voice.',
    category: ModelCategory.MODEL_CATEGORY_SPEECH_SYNTHESIS,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_SHERPA,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/runanywhere/vits-piper-en_GB-alba-medium/resolve/main/vits-piper-en_GB-alba-medium.tar.gz',
    downloadSizeBytes: 67_386_227,
    memoryRequiredBytes: 90_000_000,
    artifactType: ModelArtifactType.MODEL_ARTIFACT_TYPE_TAR_GZ_ARCHIVE,
  },

  // --- Supertonic (Supertone) ---
  {
    // Supertone's Supertonic 3 (released 2026-05-18): 31-language on-device
    // TTS. The upstream `Supertone/supertonic-3` HF repo is NOT loadable
    // as-is: sherpa-onnx's OfflineTtsSupertonicModelConfig hard-requires
    // --supertonic-unicode-indexer to literally end in ".bin" and reads it as
    // a raw int32 array (sherpa-onnx/csrc/offline-tts-supertonic-unicode-
    // processor.cc), and --supertonic-voice-style as a custom packed float32
    // binary (sherpa-onnx/csrc/offline-tts-supertonic-impl.cc,
    // ParseVoiceStyleFromBinary) — but upstream ships
    // `onnx/unicode_indexer.json` and ten separate `voice_styles/*.json`
    // files, both JSON. Using csukuangfj2's pre-converted sherpa-onnx-native
    // bundle instead (same publisher already used for the Parakeet/Canary/
    // Nemotron rows above): exact 7-file set the config requires
    // (duration_predictor, text_encoder, vector_estimator, vocoder as INT8
    // ONNX; tts.json; unicode_indexer.bin; voice.bin bundling all ten F1-F5/
    // M1-M5 styles, selectable by sid 0..9). MIT-licensed (Supertone Inc.),
    // same as upstream. Confirmed present in this app's exact pinned
    // sherpa-onnx build: @runanywhere/web-onnx@0.20.19 vendors
    // SHERPA_ONNX_VERSION_WEB=1.13.4 (core/VERSIONS at the 0.20.19 tag), and
    // `OfflineTtsSupertonicImpl`/`OfflineTtsSupertonicModelConfig`/the
    // `--supertonic-*` flags are compiled into the shipped
    // racommons-onnx-sherpa.wasm.
    id: 'sherpa-supertonic-3-tts-int8',
    name: 'Supertone Supertonic 3 TTS INT8 (Sherpa-ONNX)',
    description:
      'Supertonic 3 — fast multilingual (31-language) on-device TTS, ten built-in voice styles.',
    category: ModelCategory.MODEL_CATEGORY_SPEECH_SYNTHESIS,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_SHERPA,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/vector_estimator.int8.onnx',
    downloadSizeBytes: 145_295_768,
    memoryRequiredBytes: 195_000_000,
    files: [
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/vector_estimator.int8.onnx', filename: 'vector_estimator.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL, sizeBytes: 78_400_833 },
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/text_encoder.int8.onnx', filename: 'text_encoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 36_416_150 },
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/vocoder.int8.onnx', filename: 'vocoder.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 25_991_073 },
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/duration_predictor.int8.onnx', filename: 'duration_predictor.int8.onnx', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 3_700_147 },
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/voice.bin', filename: 'voice.bin', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 517_168 },
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/unicode_indexer.bin', filename: 'unicode_indexer.bin', role: ModelFileRole.MODEL_FILE_ROLE_COMPANION, sizeBytes: 262_144 },
      { url: 'https://huggingface.co/csukuangfj2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/resolve/cca5a0e6c96e1d2c720986bf7e75fcc81dee3ae4/tts.json', filename: 'tts.json', role: ModelFileRole.MODEL_FILE_ROLE_CONFIG, sizeBytes: 8_253 },
    ],
  },

  // ---------- VAD (Silero, ONNX) ----------
  {
    // Preserve iOS catalog parity while sourcing RunAnywhere's immutable,
    // browser-CORS-compatible Hugging Face artifact.
    id: 'silero-vad',
    name: 'Silero VAD',
    description: 'Lightweight voice activity detector.',
    category: ModelCategory.MODEL_CATEGORY_VOICE_ACTIVITY_DETECTION,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_ONNX,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/runanywhere/silero-vad-v5/resolve/main/silero_vad.onnx',
    // Actual silero_vad.onnx artifact size (verified Content-Length). Feeds the
    // post-finalize download size guard.
    downloadSizeBytes: 2_327_524,
    memoryRequiredBytes: 5_000_000,
  },

  // ---------- Embeddings / RAG ----------

  // --- Nemotron (NVIDIA) ---
  {
    // Exact P0 NVIDIA checkpoint. The shared llama.cpp plugin exposes the
    // embedding primitive for this GGUF and reports its native 2048-vector
    // output. Pin the validated revision and LFS byte count so the Web
    // download, WASM32 gate, and lifecycle route cannot drift with `main`.
    id: 'nemotron-3-embed-1b-q4_k_m',
    name: 'NVIDIA Nemotron 3 Embed 1B Q4_K_M',
    description: 'NVIDIA 2048-dimensional text embeddings via llama.cpp.',
    category: ModelCategory.MODEL_CATEGORY_EMBEDDING,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/zenmagnets/Nemotron-3-Embed-1B-Q4_K_M-GGUF/resolve/06df1fde6f7009c91f6cc3cd520081921929a678/nemotron-3-embed-1b-q4_k_m.gguf',
    downloadSizeBytes: 749_352_096,
    memoryRequiredBytes: 1_000_000_000,
  },
  {
    // Exact P0 NVIDIA checkpoint. Shared llama.cpp embedding ops produced a
    // finite, normalized 2048-vector from this artifact. Keep the exact Hub
    // revision and LFS byte count aligned with that runtime evidence.
    id: 'llama-nemotron-embed-1b-v2-q4_k_m',
    name: 'NVIDIA Llama Nemotron Embed 1B v2 Q4_K_M',
    description: 'NVIDIA 2048-dimensional text embeddings via llama.cpp.',
    category: ModelCategory.MODEL_CATEGORY_EMBEDDING,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/mykor/llama-nemotron-embed-1b-v2-GGUF/resolve/bf7c9832b1d76f86777379e58b7b74805ee58006/llama-nemotron-embed-1B-v2-Q4_K_M.gguf',
    downloadSizeBytes: 807_690_624,
    memoryRequiredBytes: 1_100_000_000,
  },

  // --- EmbeddingGemma (Google) ---
  {
    id: 'embeddinggemma-2-q4_k_xl',
    name: 'Google EmbeddingGemma 2 Q4_K_XL',
    description: 'Google 768-dimensional text embeddings for document search.',
    category: ModelCategory.MODEL_CATEGORY_EMBEDDING,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
    format: ModelFormat.MODEL_FORMAT_GGUF,
    downloadUrl:
      'https://huggingface.co/unsloth/embeddinggemma-2-GGUF/resolve/031f0d4b35536f69ab3509d4893c923264fcf253/embeddinggemma-2-UD-Q4_K_XL.gguf',
    downloadSizeBytes: 175_673_856,
    memoryRequiredBytes: 450_000_000,
  },

  // --- MiniLM (sentence-transformers) ---
  {
    // iOS parity: ModelCatalogBootstrap.swift:227-237
    id: 'all-minilm-l6-v2',
    name: 'All MiniLM L6 v2',
    description: 'Small ONNX embedding model used by the native RAG pipeline.',
    category: ModelCategory.MODEL_CATEGORY_EMBEDDING,
    framework: InferenceFramework.INFERENCE_FRAMEWORK_ONNX,
    format: ModelFormat.MODEL_FORMAT_ONNX,
    downloadUrl:
      'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main/onnx/model.onnx',
    downloadSizeBytes: 90_619_114,
    memoryRequiredBytes: 120_000_000,
    files: [
      {
        url: 'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main/onnx/model.onnx',
        filename: 'model.onnx',
        role: ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL,
        sizeBytes: 90_387_606,
      },
      {
        url: 'https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main/vocab.txt',
        filename: 'vocab.txt',
        role: ModelFileRole.MODEL_FILE_ROLE_VOCABULARY,
        sizeBytes: 231_508,
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// LoRA adapters — iOS parity: ModelCatalogBootstrap.swift:254-272
// (registerLoraAdapters). `registerArtifact` registers the catalog entry plus
// its downloadable artifact record (no bytes fetched); safe to re-run on
// every cold launch.
// ---------------------------------------------------------------------------

/** One LoRA adapter offered by the demo, registered as a catalog artifact. */
interface LoraCatalogEntry {
  id: string;
  name: string;
  description: string;
  url: string;
  filename: string;
  compatibleModels: readonly string[];
  sizeBytes: number;
  defaultScale: number;
}

// The only adapter we shipped was trained for qwen2.5-0.5b, which this catalog
// no longer carries. Re-add an adapter and its base together.
const LORA_ADAPTERS: readonly LoraCatalogEntry[] = [];

// ---------------------------------------------------------------------------
// Registration — delegated to `RunAnywhere.models.register`.
// ---------------------------------------------------------------------------

/**
 * Register the full example catalog (models + LoRA adapters) once after SDK
 * initialization — iOS parity: `ModelCatalogBootstrap.registerAll()`
 * (ModelCatalogBootstrap.swift:25-249). Returns the number of model entries
 * successfully registered.
 */
export async function registerAll(): Promise<number> {
  const registered = registerModelCatalog();
  await registerLoraAdapters();
  return registered;
}

/**
 * Seed the catalog through `RunAnywhere.models.register`, which picks the
 * single-file, archive, or multi-file path from the entry itself. Returns the
 * count successfully registered. `0` means the registry adapter is not
 * installed yet (typically because no backend WASM has loaded).
 */
export function registerModelCatalog(): number {
  let registered = 0;
  for (const entry of CATALOG) {
    if (tryRegister(entry)) {
      registered += 1;
    }
  }

  if (registered !== CATALOG.length) {
    appLogger.warning(
      `[model-catalog] registered ${registered} / ${CATALOG.length} entries`,
    );
  }
  return registered;
}

/** Get the declarative catalog. Safe to call before SDK initialization. */
export function getCatalog(): readonly CatalogEntry[] {
  return CATALOG;
}

/**
 * The catalog entries a single-modality surface deals in.
 *
 * A surface must scope its engine-failure question to the models it can
 * actually offer: Read Aloud has no business reporting that llama.cpp failed,
 * and Documents has to follow whichever framework its selected embedding model
 * uses. Categories are the same axis the model sheet already filters on
 * (`OpenSheetOptions.filterCategories`), so a view passes one list and gets a
 * consistent picker and notice.
 */
export function getCatalogForCategories(
  categories: readonly ModelCategory[],
): readonly CatalogEntry[] {
  if (categories.length === 0) return CATALOG;
  return CATALOG.filter((entry) => categories.includes(entry.category));
}

/**
 * Decide whether a catalog entry can complete the Web download/load path.
 *
 * Important: WebGPU acceleration does NOT bypass this gate. The current
 * llama.cpp Web path still stages the full GGUF in a WASM32 heap (capped at
 * 4 GiB) before any GPU upload. Reserve ~512 MiB for loader / runtime / KV
 * cache. A 3.803 GB artifact therefore cannot load here even when WebGPU is
 * available and the machine has abundant system RAM.
 *
 * Pass `context.hasWebGPU` so the unsupported copy can say so explicitly —
 * users often assume "I have WebGPU, so 27B should run."
 */
export function webModelCompatibility(
  entry: CatalogEntry,
  context: WebCompatibilityContext = {},
): WebModelCompatibility {
  const base = webSizeCompatibility(
    entry.downloadSizeBytes,
    entry.memoryRequiredBytes,
    context,
  );
  if (base.supported) return base;
  if (entry.id === 'bonsai-27b-q1_0' && !base.supported) {
    return {
      ...base,
      actionLabel: 'Too large for Web WASM',
      reference: {
        label: 'PrismML direct-WebGPU demo (separate stack)',
        url: 'https://huggingface.co/spaces/webml-community/bonsai-webgpu-kernels',
      },
    };
  }
  return base;
}

/**
 * Same 4 GiB WASM32 gate as `webModelCompatibility`, expressed over raw sizes so
 * ad-hoc models (e.g. an arbitrary Hugging Face GGUF added at runtime) can reuse
 * the identical check without first being promoted to a `CatalogEntry`.
 */
export function webSizeCompatibility(
  downloadSizeBytes: number,
  memoryRequiredBytes: number,
  context: WebCompatibilityContext = {},
): WebModelCompatibility {
  // Emscripten stages the artifact in MEMFS and llama.cpp deliberately uses
  // use_mmap=false, so the staged bytes coexist with the loaded model/runtime
  // allocation. Treating these as alternatives (`max`) can admit a model that
  // cannot fit once loading starts.
  const simultaneousBytes = downloadSizeBytes + memoryRequiredBytes;
  if (simultaneousBytes + MINIMUM_WASM_RUNTIME_HEADROOM_BYTES <= WASM32_ADDRESS_SPACE_BYTES) {
    return { supported: true };
  }

  const remainingMiB = Math.max(
    0,
    Math.round((WASM32_ADDRESS_SPACE_BYTES - simultaneousBytes) / (1024 * 1024)),
  );
  const sizeGb = (downloadSizeBytes / 1_000_000_000).toFixed(3);
  const webgpuNote = context.hasWebGPU
    ? 'Your browser has WebGPU, but that does not help here: '
    : 'Even on a WebGPU-capable browser, ';
  return {
    supported: false,
    code: WebModelCompatibilityCode.WASM32_ADDRESS_SPACE,
    actionLabel: 'Too large for Web WASM',
    reason:
      `${webgpuNote}this app's llama.cpp path must stage the full `
      + `${sizeGb} GB GGUF in a 4 GiB WASM32 heap before any GPU upload, `
      + `leaving only ${remainingMiB} MiB for loader, runtime, and KV-cache state. `
      + 'Download and load are disabled so you do not fetch a model that cannot run. '
      + 'Use a native RunAnywhere app instead.',
  };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function registerLoraAdapters(): Promise<void> {
  // Adapters are ordinary catalog artifacts in v3, so they register through
  // the same verb as models and apply through `RunAnywhere.lora.apply(id)`.
  for (const adapter of LORA_ADAPTERS) {
    try {
      RunAnywhere.models.register({
        id: adapter.id,
        name: adapter.name,
        description: adapter.description,
        framework: InferenceFramework.INFERENCE_FRAMEWORK_LLAMA_CPP,
        format: ModelFormat.MODEL_FORMAT_GGUF,
        category: ModelCategory.MODEL_CATEGORY_LANGUAGE,
        url: adapter.url,
        sizeBytes: adapter.sizeBytes,
      });
    } catch (err) {
      appLogger.warning(`[model-catalog] LoRA register(${adapter.id}) failed:`, err);
    }
  }
}

function tryRegister(entry: CatalogEntry): boolean {
  try {
    const result = registerViaFacade(entry);
    return result !== null;
  } catch (err) {
    appLogger.warning(
      `[model-catalog] register(${entry.id}) threw:`,
      err,
    );
    return false;
  }
}

const ARCHIVE_KINDS: Partial<Record<ModelArtifactType, 'tarGz' | 'zip'>> = {
  [ModelArtifactType.MODEL_ARTIFACT_TYPE_TAR_GZ_ARCHIVE]: 'tarGz',
  [ModelArtifactType.MODEL_ARTIFACT_TYPE_ZIP_ARCHIVE]: 'zip',
};

const FILE_ROLE_NAMES: Partial<Record<ModelFileRole, ModelFileRegistration['role']>> = {
  [ModelFileRole.MODEL_FILE_ROLE_PRIMARY_MODEL]: 'primary',
  [ModelFileRole.MODEL_FILE_ROLE_COMPANION]: 'companion',
  [ModelFileRole.MODEL_FILE_ROLE_VISION_PROJECTOR]: 'projector',
  [ModelFileRole.MODEL_FILE_ROLE_TOKENIZER]: 'tokenizer',
  [ModelFileRole.MODEL_FILE_ROLE_CONFIG]: 'config',
  [ModelFileRole.MODEL_FILE_ROLE_VOCABULARY]: 'vocabulary',
};

function registerViaFacade(entry: CatalogEntry): ModelInfo | null {
  return RunAnywhere.models.register({
    id: entry.id,
    name: entry.name,
    description: entry.description,
    framework: entry.framework,
    format: entry.format,
    category: entry.category,
    memoryRequiredBytes: entry.memoryRequiredBytes,
    sizeBytes: entry.downloadSizeBytes,
    contextLength: entry.contextLength,
    supportsThinking: entry.supportsThinking,
    supportsLora: entry.supportsLora,
    ...(entry.files && entry.files.length > 0
      ? {
        files: entry.files.map((file) => ({
          url: file.url,
          filename: file.filename,
          role: FILE_ROLE_NAMES[file.role],
          sizeBytes: file.sizeBytes,
          isRequired: file.isRequired,
        })),
      }
      : {
        url: entry.downloadUrl,
        archive: entry.artifactType ? ARCHIVE_KINDS[entry.artifactType] : undefined,
      }),
  });
}

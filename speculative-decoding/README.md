# Speculative Decoding Visualizations

An interactive educational suite of p5.js visualizations that teach the concepts, implementations, and trade-offs of **speculative decoding** - a technique for accelerating large language model inference.

## What is Speculative Decoding?

Speculative decoding is an optimization technique that speeds up autoregressive text generation by using a small "draft" model to predict multiple tokens quickly, then verifying them in parallel with a larger "target" model. When the draft model's predictions align with the target model, we get multiple tokens per iteration instead of just one!

### Key Benefits
- 🚀 **2-3× speedup** in token generation (with good draft models)
- ✅ **Same output distribution** as the target model
- 💰 **Cost-effective** for serving large models
- 🔄 **No training required** - works with existing models

## Visualizations Overview

### 1. Basic Concept (`01-basic-concept.js`)
**Learn the fundamentals**

Shows the core idea of speculative decoding:
- Small draft model generates K tokens sequentially
- Large target model verifies all K tokens in parallel
- Tokens are accepted/rejected based on probability matching
- Process repeats until completion

**Interactive Elements:**
- Click to generate new sequences
- Adjust speculation depth (K) with slider
- Watch real-time acceptance/rejection
- Track acceptance rate statistics

**Key Concepts:**
- Draft vs. Target models
- Speculation depth (K)
- Acceptance rate impact

---

### 2. Parallel Verification (`02-parallel-verification.js`)
**Understand the speed advantage**

Side-by-side comparison showing WHY speculative decoding is faster:
- **Left:** Traditional autoregressive (one token at a time)
- **Right:** Speculative decoding (batch verification)

**What You'll See:**
- Sequential vs. parallel processing
- Timing comparisons (ms)
- Actual speedup calculations
- Impact of K on performance

**Key Insight:**
The magic is in parallel verification! The target model processes all K tokens in a SINGLE forward pass, not K separate passes.

**Formula:**
```
Autoregressive Time: K × 100ms = 400ms (for K=4)
Speculative Time: (K × 10ms) + 100ms = 140ms
Speedup: 400ms / 140ms = 2.86×
```

---

### 3. Performance Comparison (`03-performance-comparison.js`)
**Explore the trade-offs**

Interactive dashboard showing how acceptance rate affects overall performance:

**Metrics Tracked:**
- Real-time token generation rate
- Speedup factor over time
- Tokens per second comparison
- Acceptance rate impact

**Interactive Controls:**
- Acceptance rate slider (0-100%)
- Speculation depth K (1-10)
- Live performance graphs

**Key Formula:**
```python
expected_tokens_per_step = 1 + (K - 1) × acceptance_rate
speedup = expected_tokens / (draft_time + verify_time) × auto_time
```

**Example:**
With K=4 and 70% acceptance:
- Expected tokens: 1 + (4-1) × 0.7 = 3.1 tokens/step
- Much better than 1 token/step!

---

### 4. Speculation Strategies (`04-speculation-strategies.js`)
**Compare different approaches**

Shows 4 different methods for generating candidate tokens:

#### 🎯 **Greedy**
- Always picks highest probability token
- Fast and deterministic
- Lower acceptance rate (~50-60%)
- Best when: Speed is critical, diversity not needed

#### 🎲 **Sampling**
- Samples from full probability distribution
- Matches target model's diversity
- Higher acceptance rate (~65-75%)
- Best when: Target model uses sampling

#### 🌳 **Beam Search**
- Maintains multiple candidate sequences
- Explores different paths
- Highest acceptance rate (~75-85%)
- Best when: Quality over speed, more compute available

#### 🎪 **Nucleus (Top-p)**
- Samples from top 90-95% probability mass
- Balanced diversity and quality
- Good acceptance rate (~70-80%)
- Best when: General purpose use

**Interactive:**
- Click strategy buttons to switch
- Watch probability distributions
- Compare acceptance rates
- See real-time stats

---

### 5. Metrics Dashboard (`05-metrics-dashboard.js`)
**Comprehensive performance analysis**

Full dashboard with all important metrics and trade-offs:

**Metrics Displayed:**
- ✓ Acceptance Rate (%)
- ⚡ Speedup Factor (×)
- → Tokens/Second
- ⏱ Latency (ms)
- ⚙ Efficiency (%)

**Charts:**
- Acceptance rate over time
- Speedup factor trends
- Tokens/second comparison
- Latency analysis
- Memory usage comparison
- Throughput vs Latency scatter plot

**Preset Scenarios:**
- **Optimal:** High-quality draft, balanced K
- **Poor Draft:** Low-quality draft model
- **Aggressive:** High K value
- **Conservative:** Low K value

**Trade-off Analysis:**
Shows recommendations based on current settings:
- When to increase/decrease K
- Draft model quality suggestions
- Memory overhead warnings
- Optimal configuration hints

---

### 6. Algorithm Walkthrough (`06-algorithm-walkthrough.js`)
**Step-by-step implementation guide**

Interactive step-through of the complete algorithm with pseudocode:

**Steps:**
1. **Initialize** - Start with prompt tokens
2. **Draft Generation** - Small model generates K tokens
3. **Parallel Verification** - Target model verifies in one pass
4. **Accept/Reject** - Compare distributions, accept until rejection
5. **Update State** - Add accepted tokens, repeat
6. **Complete** - Summary of benefits

**Features:**
- Click through each step
- Auto-play mode
- Pseudocode for each step
- Visual state representation
- Speed control slider

**Pseudocode Example:**
```python
# Step 2: Draft Generation
candidates = []
for i in range(K):
    next_token = draft_model.generate(tokens)
    candidates.append(next_token)
    tokens.append(next_token)

# Step 3: Parallel Verification
input = tokens + candidates  # Single batch!
logits = target_model(input)
probs = softmax(logits)

# Step 4: Accept/Reject
accepted = []
for i in range(K):
    if should_accept(draft_probs[i], target_probs[i]):
        accepted.append(candidates[i])
    else:
        break  # Stop at first rejection
```

---

## How to Use

### Quick Start
1. Copy the code from any `.js` file
2. Go to [p5.js Web Editor](https://editor.p5js.org/)
3. Paste the code
4. Click "Play" ▶️
5. Interact with the visualization!

### Recommended Learning Path

**Beginner:**
1. Start with `01-basic-concept.js` - Understand the core idea
2. Move to `02-parallel-verification.js` - See why it's faster
3. Try `06-algorithm-walkthrough.js` - Learn the implementation

**Intermediate:**
1. Explore `03-performance-comparison.js` - Understand trade-offs
2. Compare `04-speculation-strategies.js` - Learn different approaches

**Advanced:**
1. Analyze `05-metrics-dashboard.js` - Deep dive into all metrics
2. Experiment with different configurations
3. Understand optimal settings for different scenarios

---

## Key Concepts Explained

### Acceptance Rate
**What it is:** Percentage of draft tokens accepted by target model

**Why it matters:**
- High acceptance (>70%) = good speedup
- Low acceptance (<50%) = might be slower than autoregressive!

**Factors affecting it:**
- Draft model quality (bigger draft = higher acceptance)
- Draft model similarity to target
- Speculation strategy (sampling vs greedy)
- Task difficulty

### Speculation Depth (K)
**What it is:** Number of tokens the draft model generates ahead

**Trade-offs:**
```
Low K (1-2):
✅ Lower latency
✅ Less memory
❌ Less speedup potential

High K (7-10):
✅ More speedup (if acceptance is high)
❌ Higher latency
❌ More memory
❌ Wasted work if acceptance is low
```

**Optimal K:** Usually 3-5 for most scenarios

### Expected Tokens Per Step
**Formula:** `1 + (K - 1) × acceptance_rate`

**Examples:**
- K=4, acceptance=0.8: `1 + 3 × 0.8 = 3.4` tokens/step ✨
- K=4, acceptance=0.3: `1 + 3 × 0.3 = 1.9` tokens/step 😕
- K=8, acceptance=0.9: `1 + 7 × 0.9 = 7.3` tokens/step 🚀

### Speedup Calculation
```python
# Time for autoregressive
auto_time = tokens_needed × target_model_time

# Time for speculative
spec_time = num_iterations × (draft_time + verify_time)
         = (tokens_needed / expected_tokens) × (K × draft_time + verify_time)

# Speedup
speedup = auto_time / spec_time
```

**Example:**
Generate 100 tokens with K=4, 70% acceptance:
- Expected tokens/step: 3.1
- Iterations needed: 100 / 3.1 = 32
- Autoregressive: 100 × 100ms = 10,000ms
- Speculative: 32 × (40ms + 100ms) = 4,480ms
- **Speedup: 2.23×** 🎉

---

## Implementation Tips

### Choosing a Draft Model
1. **Size:** 10-30% of target model parameters
2. **Architecture:** Same family (GPT-like draft for GPT-like target)
3. **Training:** Distilled from target or trained on same data
4. **Quality:** Balance speed vs acceptance rate

**Examples:**
- Target: GPT-4 (1.7T params) → Draft: GPT-2 (125M params)
- Target: LLaMA-70B → Draft: LLaMA-7B
- Target: Claude-3-Opus → Draft: Claude-3-Haiku

### Optimal K Selection
```python
def choose_K(acceptance_rate, draft_speed, verify_speed):
    # Rule of thumb
    if acceptance_rate > 0.8:
        return 5-7  # High acceptance, be aggressive
    elif acceptance_rate > 0.6:
        return 3-5  # Balanced
    else:
        return 2-3  # Low acceptance, be conservative
```

### When to Use Speculative Decoding
✅ **Good use cases:**
- Serving large models in production
- Batch processing with consistent patterns
- Tasks where draft model can predict well
- When you have a good small model available

❌ **Poor use cases:**
- Draft model too slow or too large
- Extremely creative/diverse generation needed
- Very short sequences
- Tasks draft model fails at

---

## Performance Characteristics

### Memory Overhead
```
Additional Memory = K × hidden_size × num_layers
```

Typically **5-15% increase** for K=4-6

### Latency vs Throughput Trade-off
- **Latency:** Time for first token (slightly higher)
- **Throughput:** Tokens per second (2-3× higher!)

**Graph:**
```
         Throughput
            ↑
   Spec  •  |
            |
            |
   Auto  •  |
            └─────────→ Latency
```

---

## Advanced Topics

### Rejection Sampling Math
The acceptance probability uses **rejection sampling**:

```python
accept_prob = min(1, target_prob / draft_prob)
```

This ensures the final distribution matches the target model exactly!

### Multi-Step Speculation
Some implementations speculate multiple steps ahead:
```
Draft → K tokens
Draft → K more tokens (from first K)
Draft → K more tokens (from second K)
...
Verify all at once!
```

### Batched Speculation
Process multiple sequences simultaneously:
- Share draft model computation
- Batch verification in target model
- Even higher throughput!

---

## References & Further Reading

### Papers
- **"Fast Inference from Transformers via Speculative Decoding"** - Leviathan et al., 2022
- **"Accelerating Large Language Model Decoding with Speculative Sampling"** - Chen et al., 2023
- **"SpecInfer: Accelerating Generative LLM Serving with Speculative Inference"** - Miao et al., 2023

### Key Ideas
- Rejection sampling preserves distribution
- Parallel verification is the key speedup
- Draft model quality determines effectiveness
- Works with any autoregressive model!

---

## Visualization Features

All visualizations include:
- 🎨 Beautiful color-coded visuals
- 🎮 Interactive controls
- 📊 Real-time metrics
- 📝 Educational annotations
- 🔄 Smooth animations
- 📱 Responsive design

---

## Technical Details

**Framework:** p5.js (JavaScript)
**Rendering:** Canvas 2D
**Size:** 1400×800 to 1600×1000px
**Performance:** 60 FPS smooth animations
**Compatibility:** All modern browsers

---

## Credits

Created to teach speculative decoding through interactive visualization.

**Concepts:** Based on research papers from Google, DeepMind, and academic institutions
**Visualizations:** Original interactive p5.js implementations
**Educational Focus:** Learning through doing and seeing

---

## Quick Reference

### Formulas
```python
acceptance_rate = accepted_tokens / total_tokens
expected_tokens = 1 + (K - 1) × acceptance_rate
speedup = (expected_tokens × target_time) / (K × draft_time + target_time)
efficiency = accepted_tokens / total_tokens
```

### Typical Values
- **Acceptance Rate:** 60-80%
- **Optimal K:** 3-5
- **Speedup:** 2-3×
- **Draft Model Size:** 10-30% of target
- **Memory Overhead:** 5-15%

### Color Legend
- 🟦 **Blue/Cyan:** Draft model
- 🟥 **Red/Pink:** Target model
- 🟩 **Green:** Accepted tokens
- 🟥 **Red:** Rejected tokens
- 🟨 **Yellow:** Processing/Active

---

## License

These visualizations are provided for educational purposes. Feel free to use, modify, and share!

---

**Happy Learning! 🚀**

Explore, experiment, and understand how speculative decoding accelerates large language models!

/**
 * DEEPSEEK V3.2-EXP API INTEGRATION
 * Chief Reasoning & Architecture Specialist
 * Provider: Novita AI
 * Model: deepseek/deepseek-v3.2-exp (685B parameters)
 */

const https = require('https');

class DeepSeekAPI {
    constructor(apiKey = null) {
        this.endpoint = 'https://api.novita.ai/openai/chat/completions';
        this.model = 'deepseek/deepseek-v3.2-exp';
        this.maxTokens = 65536; // Massive context window
        this.temperature = 0.7;
        this.apiKey = apiKey || process.env.NOVITA_API_KEY;

        console.log('[DEEPSEEK] 🧠 DeepSeek V3.2-Exp initialized via Novita AI');
        console.log('[DEEPSEEK] Parameters: 685B (671B main + 14B MTP)');
        console.log('[DEEPSEEK] Context: 65,536 tokens with DeepSeek Sparse Attention');
    }

    /**
     * Call DeepSeek V3.2-Exp for complex reasoning tasks
     * @param {string} prompt - The task prompt
     * @param {object} options - Optional configuration
     */
    async reason(prompt, options = {}) {
        console.log('[DEEPSEEK] 🧠 Initiating reasoning task...');

        const messages = [
            {
                role: 'system',
                content: 'You are DeepSeek V3.2-Exp, a 685B parameter AI specialist excelling at complex reasoning, system architecture design, and deep code analysis. You leverage DeepSeek Sparse Attention for long-context understanding.'
            },
            {
                role: 'user',
                content: prompt
            }
        ];

        return this.callAPI(messages, options);
    }

    /**
     * Call DeepSeek for system architecture design
     */
    async designArchitecture(requirements, options = {}) {
        console.log('[DEEPSEEK] 🏗️ Designing system architecture...');

        const messages = [
            {
                role: 'system',
                content: 'You are an expert system architect. Design scalable, maintainable, and efficient architectures.'
            },
            {
                role: 'user',
                content: `Design a system architecture for the following requirements:\n\n${requirements}`
            }
        ];

        return this.callAPI(messages, options);
    }

    /**
     * Call DeepSeek for deep code analysis
     */
    async analyzeCode(code, context = '', options = {}) {
        console.log('[DEEPSEEK] 🔍 Performing deep code analysis...');

        const messages = [
            {
                role: 'system',
                content: 'You are a code analysis expert. Provide deep insights, optimization opportunities, and potential issues.'
            },
            {
                role: 'user',
                content: `Analyze this code in detail:\n\n${context ? `Context: ${context}\n\n` : ''}Code:\n${code}`
            }
        ];

        return this.callAPI(messages, options);
    }

    /**
     * Call DeepSeek for optimization suggestions
     */
    async optimize(code, goals = '', options = {}) {
        console.log('[DEEPSEEK] ⚡ Optimizing code...');

        const messages = [
            {
                role: 'system',
                content: 'You are an optimization specialist. Suggest performance improvements while maintaining code quality.'
            },
            {
                role: 'user',
                content: `Optimize this code${goals ? ` for: ${goals}` : ''}:\n\n${code}`
            }
        ];

        return this.callAPI(messages, options);
    }

    /**
     * Process long documents with DeepSeek Sparse Attention
     */
    async processLongDocument(document, task, options = {}) {
        console.log('[DEEPSEEK] 📄 Processing long document (DeepSeek Sparse Attention)...');

        const messages = [
            {
                role: 'system',
                content: 'You have a 65,536 token context window with DeepSeek Sparse Attention. Analyze the entire document comprehensively.'
            },
            {
                role: 'user',
                content: `Task: ${task}\n\nDocument:\n${document}`
            }
        ];

        return this.callAPI(messages, {
            ...options,
            maxTokens: 65536 // Use full context window
        });
    }

    /**
     * Core API call method
     */
    async callAPI(messages, options = {}) {
        const requestBody = JSON.stringify({
            model: this.model,
            messages: messages,
            max_tokens: options.maxTokens || this.maxTokens,
            temperature: options.temperature || this.temperature,
            ...options.additionalParams
        });

        return new Promise((resolve, reject) => {
            const url = new URL(this.endpoint);

            const requestOptions = {
                hostname: url.hostname,
                path: url.pathname,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(requestBody)
                }
            };

            // Add API key if available
            if (this.apiKey) {
                requestOptions.headers['Authorization'] = `Bearer ${this.apiKey}`;
            }

            const req = https.request(requestOptions, (res) => {
                let data = '';

                res.on('data', (chunk) => {
                    data += chunk;
                });

                res.on('end', () => {
                    try {
                        const response = JSON.parse(data);

                        if (res.statusCode === 200) {
                            const content = response.choices?.[0]?.message?.content;

                            if (content) {
                                console.log('[DEEPSEEK] ✅ Response received');
                                console.log('[DEEPSEEK] Tokens used:', response.usage?.total_tokens || 'Unknown');

                                resolve({
                                    success: true,
                                    content: content,
                                    usage: response.usage,
                                    model: response.model
                                });
                            } else {
                                reject(new Error('No content in response'));
                            }
                        } else {
                            reject(new Error(`API error: ${res.statusCode} - ${data}`));
                        }
                    } catch (error) {
                        reject(new Error(`Parse error: ${error.message}`));
                    }
                });
            });

            req.on('error', (error) => {
                console.error('[DEEPSEEK] ❌ API call failed:', error.message);
                reject(error);
            });

            req.setTimeout(120000, () => {
                req.destroy();
                reject(new Error('Request timeout (120s)'));
            });

            req.write(requestBody);
            req.end();
        });
    }

    /**
     * Test the DeepSeek API connection
     */
    async test() {
        console.log('[DEEPSEEK] 🧪 Testing API connection...');

        try {
            const result = await this.reason('What are your capabilities as DeepSeek V3.2-Exp?', {
                maxTokens: 500
            });

            console.log('[DEEPSEEK] ✅ Test successful!');
            console.log('[DEEPSEEK] Response:', result.content.substring(0, 200) + '...');

            return { success: true, result };
        } catch (error) {
            console.error('[DEEPSEEK] ❌ Test failed:', error.message);
            return { success: false, error: error.message };
        }
    }
}

// Export for use in other modules
module.exports = DeepSeekAPI;

// CLI test if run directly
if (require.main === module) {
    console.log('🧠 DeepSeek V3.2-Exp API Test');
    console.log('=' .repeat(50));

    // Use API key from secure vault
    const deepseek = new DeepSeekAPI(process.env.NOVITA_API_KEY || 'YOUR_NOVITA_API_KEY_HERE');

    deepseek.test().then((result) => {
        if (result.success) {
            console.log('\n✅ DeepSeek V3.2-Exp is ready!');
            console.log('\nCapabilities:');
            console.log('  • Complex reasoning & problem solving');
            console.log('  • System architecture design');
            console.log('  • Deep code analysis & optimization');
            console.log('  • Long document processing (65K tokens)');
            console.log('  • Multi-step reasoning tasks');
        } else {
            console.log('\n❌ DeepSeek API test failed');
            console.log('Error:', result.error);
        }
    });
}

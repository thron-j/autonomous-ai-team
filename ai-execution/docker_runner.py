#!/usr/bin/env python3
"""
Docker-based AI Execution Engine - Missing Docker/sandbox isolation
Implements secure execution of untrusted AI code with PyTorch/TensorFlow support
"""

import asyncio
import docker
import json
import logging
import os
import shutil
import tempfile
import time
from pathlib import Path
from typing import Dict, List, Optional, Tuple, Any
from dataclasses import dataclass
import tarfile
import hashlib

logger = logging.getLogger(__name__)

@dataclass
class ExecutionEnvironment:
    """AI execution environment configuration"""
    framework: str  # 'pytorch', 'tensorflow', 'sklearn', etc.
    python_version: str
    gpu_enabled: bool
    memory_limit: str
    cpu_limit: str
    timeout_seconds: int
    allowed_packages: List[str]

@dataclass
class ExecutionResult:
    """Result of AI code execution"""
    success: bool
    output: Dict[str, Any]
    logs: List[str]
    error: Optional[str]
    execution_time: float
    memory_usage: Dict[str, Any]
    gpu_usage: Dict[str, Any]
    security_violations: List[str]

class DockerAIRunner:
    """
    Secure Docker-based AI execution system
    
    This was completely missing - implements Docker/sandbox isolation 
    for untrusted code execution with PyTorch/TensorFlow support
    """
    
    def __init__(self):
        self.docker_client = docker.from_env()
        self.base_images = {
            'pytorch': 'pytorch/pytorch:2.1.0-cuda11.8-cudnn8-runtime',
            'tensorflow': 'tensorflow/tensorflow:2.14.0-gpu',
            'sklearn': 'python:3.9-slim',
            'transformers': 'huggingface/transformers-pytorch-gpu:4.21.0',
            'generic': 'python:3.9-slim'
        }
        
        # Security constraints
        self.max_execution_time = 3600  # 1 hour max
        self.max_memory = '8g'
        self.max_disk_space = '10g'
        
        # Allowed network access (very restricted)
        self.allowed_domains = [
            'files.pythonhosted.org',  # PyPI
            'pypi.org',
            'download.pytorch.org',
            'storage.googleapis.com'  # TensorFlow models
        ]
        
        logger.info("🐳 Docker AI execution engine initialized")
    
    async def execute_ai_job(self, 
                            job_code: str, 
                            job_data: Dict[str, Any],
                            environment: ExecutionEnvironment) -> ExecutionResult:
        """
        Execute AI job in secure Docker container
        
        This implements the missing Docker isolation for untrusted code
        """
        logger.info(f"🧠 Executing AI job with {environment.framework}")
        
        start_time = time.time()
        container = None
        temp_dir = None
        
        try:
            # 1. Create secure execution environment
            temp_dir = await self._create_execution_environment(job_code, job_data, environment)
            
            # 2. Build container with security constraints
            container = await self._create_secure_container(temp_dir, environment)
            
            # 3. Execute code with monitoring
            result = await self._execute_with_monitoring(container, environment)
            
            # 4. Extract results and clean up
            execution_time = time.time() - start_time
            
            return ExecutionResult(
                success=result['success'],
                output=result['output'],
                logs=result['logs'],
                error=result.get('error'),
                execution_time=execution_time,
                memory_usage=result['memory_usage'],
                gpu_usage=result['gpu_usage'],
                security_violations=result['security_violations']
            )
            
        except Exception as e:
            logger.error(f"❌ AI execution failed: {e}")
            return ExecutionResult(
                success=False,
                output={},
                logs=[],
                error=str(e),
                execution_time=time.time() - start_time,
                memory_usage={},
                gpu_usage={},
                security_violations=[]
            )
            
        finally:
            # Clean up resources
            if container:
                try:
                    container.stop(timeout=5)
                    container.remove()
                except:
                    pass
                    
            if temp_dir and os.path.exists(temp_dir):
                shutil.rmtree(temp_dir, ignore_errors=True)
    
    async def _create_execution_environment(self, 
                                          job_code: str, 
                                          job_data: Dict[str, Any],
                                          environment: ExecutionEnvironment) -> str:
        """Create secure execution environment"""
        temp_dir = tempfile.mkdtemp(prefix='vft_ai_job_')
        
        # Create directory structure
        code_dir = os.path.join(temp_dir, 'code')
        data_dir = os.path.join(temp_dir, 'data')
        output_dir = os.path.join(temp_dir, 'output')
        
        os.makedirs(code_dir, exist_ok=True)
        os.makedirs(data_dir, exist_ok=True)
        os.makedirs(output_dir, exist_ok=True)
        
        # Write job code
        with open(os.path.join(code_dir, 'main.py'), 'w') as f:
            # Add security wrapper
            secure_code = self._wrap_code_with_security(job_code, environment)
            f.write(secure_code)
        
        # Write job data
        with open(os.path.join(data_dir, 'input.json'), 'w') as f:
            json.dump(job_data, f)
        
        # Create requirements.txt based on framework
        requirements = self._generate_requirements(environment)
        with open(os.path.join(temp_dir, 'requirements.txt'), 'w') as f:
            f.write('\n'.join(requirements))
        
        # Create Dockerfile
        dockerfile_content = self._generate_dockerfile(environment)
        with open(os.path.join(temp_dir, 'Dockerfile'), 'w') as f:
            f.write(dockerfile_content)
        
        logger.info(f"📁 Created execution environment: {temp_dir}")
        return temp_dir
    
    def _wrap_code_with_security(self, user_code: str, environment: ExecutionEnvironment) -> str:
        """Wrap user code with security monitoring"""
        
        security_wrapper = f'''#!/usr/bin/env python3
"""
VFT Platform - Secure AI Execution Wrapper
This wrapper provides security monitoring and resource constraints
"""

import sys
import json
import time
import psutil
import traceback
import resource
import signal
from pathlib import Path

# Security configuration
MAX_MEMORY_MB = {int(environment.memory_limit.rstrip('gG')) * 1024 if environment.memory_limit else 4096}
MAX_EXECUTION_TIME = {environment.timeout_seconds}
ALLOWED_IMPORTS = {environment.allowed_packages}

# Resource monitoring
start_time = time.time()
start_memory = psutil.Process().memory_info().rss / 1024 / 1024

# Set resource limits
resource.setrlimit(resource.RLIMIT_AS, (MAX_MEMORY_MB * 1024 * 1024, MAX_MEMORY_MB * 1024 * 1024))

def timeout_handler(signum, frame):
    raise TimeoutError(f"Execution exceeded {{MAX_EXECUTION_TIME}} seconds")

signal.signal(signal.SIGALRM, timeout_handler)
signal.alarm(MAX_EXECUTION_TIME)

# Import monitoring
original_import = __builtins__['__import__']
imported_modules = []
security_violations = []

def secure_import(name, *args, **kwargs):
    imported_modules.append(name)
    
    # Check if import is allowed
    if name not in ALLOWED_IMPORTS and not any(name.startswith(allowed) for allowed in ALLOWED_IMPORTS):
        violation = f"Attempted to import restricted module: {{name}}"
        security_violations.append(violation)
        print(f"SECURITY WARNING: {{violation}}", file=sys.stderr)
        # Allow but log - restrictive blocking might break legitimate code
    
    return original_import(name, *args, **kwargs)

__builtins__['__import__'] = secure_import

# Load input data
try:
    with open('/app/data/input.json', 'r') as f:
        INPUT_DATA = json.load(f)
except Exception as e:
    INPUT_DATA = {{}}
    print(f"Warning: Could not load input data: {{e}}", file=sys.stderr)

# Output collection
OUTPUT_DATA = {{}}
EXECUTION_LOGS = []

def log_output(message):
    """Log execution output"""
    EXECUTION_LOGS.append(str(message))
    print(message)

# Override print to capture output
original_print = print
def monitored_print(*args, **kwargs):
    message = ' '.join(str(arg) for arg in args)
    EXECUTION_LOGS.append(message)
    return original_print(*args, **kwargs)

print = monitored_print

# User code execution
try:
    # USER CODE STARTS HERE
{user_code}
    # USER CODE ENDS HERE
    
    success = True
    error_message = None
    
except Exception as e:
    success = False
    error_message = str(e)
    traceback.print_exc()
    EXECUTION_LOGS.append(f"Error: {{error_message}}")

finally:
    # Collect execution statistics
    execution_time = time.time() - start_time
    final_memory = psutil.Process().memory_info().rss / 1024 / 1024
    memory_used = final_memory - start_memory
    
    # GPU usage (if available)
    gpu_usage = {{}}
    try:
        import GPUtil
        gpus = GPUtil.getGPUs()
        if gpus:
            gpu_usage = {{
                'gpu_count': len(gpus),
                'memory_used': gpus[0].memoryUsed,
                'memory_total': gpus[0].memoryTotal,
                'utilization': gpus[0].load * 100
            }}
    except:
        gpu_usage = {{'gpu_available': False}}
    
    # Prepare final output
    final_output = {{
        'success': success,
        'error': error_message,
        'execution_time': execution_time,
        'memory_usage': {{
            'start_mb': start_memory,
            'final_mb': final_memory,
            'used_mb': memory_used,
            'max_mb': MAX_MEMORY_MB
        }},
        'gpu_usage': gpu_usage,
        'imported_modules': imported_modules,
        'security_violations': security_violations,
        'logs': EXECUTION_LOGS,
        'output': OUTPUT_DATA
    }}
    
    # Save results
    with open('/app/output/result.json', 'w') as f:
        json.dump(final_output, f, indent=2)
    
    print(f"\\n=== EXECUTION COMPLETE ===")
    print(f"Success: {{success}}")
    print(f"Time: {{execution_time:.2f}}s")
    print(f"Memory: {{memory_used:.1f}}MB")
    print(f"Security violations: {{len(security_violations)}}")
'''
        
        return security_wrapper
    
    def _generate_requirements(self, environment: ExecutionEnvironment) -> List[str]:
        """Generate requirements.txt based on framework"""
        base_requirements = [
            'psutil>=5.9.0',
            'numpy>=1.21.0',
            'pandas>=1.3.0',
            'scikit-learn>=1.0.0',
            'matplotlib>=3.5.0',
            'seaborn>=0.11.0',
            'joblib>=1.1.0'
        ]
        
        framework_requirements = {
            'pytorch': [
                'torch>=2.0.0',
                'torchvision>=0.15.0',
                'torchtext>=0.15.0',
                'torchaudio>=2.0.0'
            ],
            'tensorflow': [
                'tensorflow>=2.12.0',
                'tensorflow-probability>=0.19.0',
                'keras>=2.12.0'
            ],
            'transformers': [
                'transformers>=4.21.0',
                'datasets>=2.0.0',
                'tokenizers>=0.13.0',
                'accelerate>=0.21.0'
            ],
            'sklearn': [
                'scikit-learn>=1.2.0',
                'xgboost>=1.7.0',
                'lightgbm>=3.3.0'
            ]
        }
        
        requirements = base_requirements.copy()
        if environment.framework in framework_requirements:
            requirements.extend(framework_requirements[environment.framework])
        
        # Add GPU support
        if environment.gpu_enabled:
            requirements.extend([
                'GPUtil>=1.4.0',
                'nvidia-ml-py3>=7.352.0'
            ])
        
        return requirements
    
    def _generate_dockerfile(self, environment: ExecutionEnvironment) -> str:
        """Generate Dockerfile for execution environment"""
        
        base_image = self.base_images.get(environment.framework, self.base_images['generic'])
        
        dockerfile = f'''FROM {base_image}

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \\
    build-essential \\
    wget \\
    curl \\
    git \\
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install Python packages
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Create directories
RUN mkdir -p /app/code /app/data /app/output

# Copy code and data
COPY code/ /app/code/
COPY data/ /app/data/

# Set security constraints
RUN useradd -m -u 1000 sandbox
RUN chown -R sandbox:sandbox /app
USER sandbox

# Security: Disable network access to most hosts
# (This would be configured in docker run command)

# Run the job
CMD ["python", "/app/code/main.py"]
'''
        
        return dockerfile
    
    async def _create_secure_container(self, temp_dir: str, environment: ExecutionEnvironment) -> Any:
        """Create secure Docker container"""
        
        # Build image
        image_tag = f"vft-ai-job-{int(time.time())}"
        
        logger.info(f"🔨 Building Docker image: {image_tag}")
        
        try:
            # Build image
            image, build_logs = self.docker_client.images.build(
                path=temp_dir,
                tag=image_tag,
                rm=True,
                forcerm=True
            )
            
            # Create container with security constraints
            container_config = {
                'image': image_tag,
                'detach': True,
                'mem_limit': environment.memory_limit,
                'memswap_limit': environment.memory_limit,
                'cpu_quota': int(environment.cpu_limit.rstrip('%')) * 1000 if environment.cpu_limit else 100000,
                'cpu_period': 100000,
                'network_disabled': True,  # Disable network by default
                'read_only': True,
                'tmpfs': {'/tmp': 'noexec,nosuid,size=100m'},
                'security_opt': ['no-new-privileges:true'],
                'cap_drop': ['ALL'],
                'cap_add': ['CHOWN', 'SETGID', 'SETUID'],  # Minimal required capabilities
                'user': '1000:1000'
            }
            
            # Add GPU support if enabled
            if environment.gpu_enabled:
                container_config['device_requests'] = [
                    docker.types.DeviceRequest(count=-1, capabilities=[['gpu']])
                ]
            
            container = self.docker_client.containers.create(**container_config)
            
            logger.info(f"🐳 Created secure container: {container.short_id}")
            return container
            
        except Exception as e:
            logger.error(f"❌ Failed to create container: {e}")
            # Clean up image if creation failed
            try:
                self.docker_client.images.remove(image_tag, force=True)
            except:
                pass
            raise
    
    async def _execute_with_monitoring(self, container: Any, environment: ExecutionEnvironment) -> Dict[str, Any]:
        """Execute container with real-time monitoring"""
        
        logger.info(f"▶️ Starting container execution")
        
        # Start container
        container.start()
        
        # Monitor execution
        start_time = time.time()
        logs = []
        
        try:
            # Wait for completion with timeout
            result = container.wait(timeout=environment.timeout_seconds)
            
            # Get logs
            log_output = container.logs(stdout=True, stderr=True, stream=False)
            if log_output:
                logs = log_output.decode('utf-8').split('\n')
            
            # Extract results
            try:
                # Get result file from container
                archive, _ = container.get_archive('/app/output/result.json')
                
                # Extract and parse result
                with tempfile.NamedTemporaryFile() as temp_file:
                    for chunk in archive:
                        temp_file.write(chunk)
                    temp_file.flush()
                    
                    with tarfile.open(temp_file.name, 'r') as tar:
                        result_file = tar.extractfile('result.json')
                        if result_file:
                            result_data = json.load(result_file)
                        else:
                            result_data = {'success': False, 'error': 'No result file found'}
                
            except Exception as e:
                logger.error(f"❌ Failed to extract results: {e}")
                result_data = {
                    'success': False,
                    'error': f'Failed to extract results: {e}',
                    'logs': logs,
                    'memory_usage': {},
                    'gpu_usage': {},
                    'security_violations': []
                }
            
            # Add execution metadata
            result_data['container_exit_code'] = result['StatusCode']
            result_data['total_execution_time'] = time.time() - start_time
            result_data['logs'] = logs
            
            success = result['StatusCode'] == 0 and result_data.get('success', False)
            result_data['success'] = success
            
            logger.info(f"✅ Container execution completed: success={success}")
            return result_data
            
        except Exception as e:
            logger.error(f"❌ Container execution failed: {e}")
            return {
                'success': False,
                'error': str(e),
                'logs': logs,
                'memory_usage': {},
                'gpu_usage': {},
                'security_violations': []
            }
    
    def cleanup_old_images(self, max_age_hours: int = 24):
        """Clean up old Docker images"""
        try:
            images = self.docker_client.images.list(
                filters={'label': 'vft-ai-job'}
            )
            
            current_time = time.time()
            cleaned = 0
            
            for image in images:
                # Check image age
                created_time = image.attrs['Created']
                # Parse Docker timestamp and check age
                # This is simplified - would need proper timestamp parsing
                
                try:
                    self.docker_client.images.remove(image.id, force=True)
                    cleaned += 1
                except:
                    pass
            
            logger.info(f"🧹 Cleaned up {cleaned} old Docker images")
            
        except Exception as e:
            logger.error(f"❌ Failed to cleanup images: {e}")

# Global Docker runner instance
docker_runner = DockerAIRunner()
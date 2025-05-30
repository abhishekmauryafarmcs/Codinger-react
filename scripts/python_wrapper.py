import sys
import os

def normalize_output(output):
    # Convert all line endings to LF
    output = output.replace('\r\n', '\n').replace('\r', '\n')
    # Split into lines and remove trailing whitespace
    lines = [line.rstrip() for line in output.split('\n')]
    # Remove empty lines at the end
    while lines and not lines[-1]:
        lines.pop()
    return '\n'.join(lines)

def wrap_print():
    # Store the original print function
    original_print = print
    
    def custom_print(*args, **kwargs):
        # Convert all arguments to strings
        str_args = [str(arg) for arg in args]
        
        # Join with space only if there are multiple arguments
        output = ' '.join(str_args) if str_args else ''
        
        # Handle end parameter (default to newline)
        end = kwargs.get('end', '\n')
        
        # Write to stdout without buffering
        sys.stdout.write(output + end)
        sys.stdout.flush()
    
    return custom_print

def main():
    if len(sys.argv) < 2:
        print("Usage: python_wrapper.py <source_file>", file=sys.stderr)
        sys.exit(1)
        
    source_file = sys.argv[1]
    
    # Read the source code
    with open(source_file, 'r', encoding='utf-8') as f:
        source_code = f.read()
    
    # Create a new globals dict with our custom print function
    globals_dict = {
        'print': wrap_print(),
        '__name__': '__main__',
        '__file__': source_file,
    }
    
    try:
        # Execute the code with the custom print function
        exec(source_code, globals_dict)
        
        # Normalize any remaining output in sys.stdout
        sys.stdout.flush()
        
    except Exception as e:
        print(f"Error: {str(e)}", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
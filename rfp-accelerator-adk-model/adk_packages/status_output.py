"""
Module for printing relevant information.
"""
def print_status(text: str, stat="INFO"):
    """A wrapper function for printing logs in structured format."""
    print(f"[rfp-accelerator-adk-log] [STATUS] [{stat}] " + str(text)[0:50])

"""
Input validation utilities.
"""

def validate_dict_values(data: dict, expected_types: dict) -> bool:
    """
    Validate the type of each value in a dictionary.

    Returns True if any value has the wrong type, False if all are valid.
    """
    for key, value in data.items():
        if not isinstance(value, expected_types[key]):
            return True
    return False

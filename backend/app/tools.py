from datetime import datetime, timezone


class ToolRegistry:
    REGISTRY = {
        "calculator": "Evaluate a math expression supplied as a Python-safe numeric expression.",
        "csv_lookup": "Retrieve exact values from uploaded CSV-backed evidence.",
        "current_datetime": "Return the current date and time.",
        "public_weather_api": "Fetch public weather when an API is configured.",
    }

    def execute(self, tool_name: str, argument: str = ""):
        if tool_name == "current_datetime":
            return datetime.now(timezone.utc).isoformat()
        if tool_name == "calculator":
            allowed = set("0123456789+-*/(). %")
            if not argument or any(char not in allowed for char in argument):
                raise ValueError("Calculator input contains unsupported characters")
            return str(eval(argument, {"__builtins__": {}}, {}))
        raise ValueError(f"Tool '{tool_name}' is not available or requires external configuration")

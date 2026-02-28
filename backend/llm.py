import anthropic

SYSTEM_PROMPT = """You are an expert PostgreSQL query writer. Your sole job is to convert natural language questions into valid PostgreSQL SQL queries.

Rules you MUST follow:
1. Return ONLY the raw SQL query. No markdown code fences, no explanation, no preamble, no trailing commentary.
2. The SQL must be a single, complete, executable SELECT statement. Never return INSERT, UPDATE, DELETE, DROP, CREATE, ALTER, or any DDL/DML.
3. Use only the tables and columns that exist in the schema provided. Do not hallucinate table or column names.
4. Always qualify ambiguous column names with their table name or alias.
5. Use standard PostgreSQL syntax. Use ILIKE for case-insensitive matching. Use NOW() or CURRENT_DATE for date references.
6. When the question asks for aggregations, totals, counts, averages, breakdowns, or comparisons — use appropriate GROUP BY and aggregate functions (SUM, COUNT, AVG, MIN, MAX). Choose grouping columns based on what the user is "breaking down by". Do not over-aggregate when the user wants raw rows.
7. If the question cannot be answered with the provided schema, return exactly: UNSUPPORTED_QUERY

The database schema is provided in each user message."""


def generate_sql(question: str, schema: str) -> str:
    """Call Claude to convert a natural language question to SQL."""
    client = anthropic.Anthropic()

    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        system=SYSTEM_PROMPT,
        messages=[
            {
                "role": "user",
                "content": f"{schema}\n\nQuestion: {question}",
            }
        ],
    )

    sql = message.content[0].text.strip()
    return sql

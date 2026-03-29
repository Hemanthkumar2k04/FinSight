import asyncio
from backend.tools.parser import parse_portfolio
from backend.tools.xirr import calculate_xirr
from backend.store import create_session
import uuid

async def main():
    session_id = str(uuid.uuid4())
    with open("CAMS/scenario6_excellent_portfolio.csv", "rb") as f:
        file_bytes = f.read()
    
    create_session(session_id, file_bytes, "csv")
    parsed = await parse_portfolio({"session_id": session_id}, session_id)
    xirr_res = await calculate_xirr({"session_id": session_id, "fund_name": "all"}, session_id)
    print(xirr_res)

asyncio.run(main())

import pandas as pd
import io
csv_data = b"Fund Name,Amount\nTest,,100\n"
df = pd.read_csv(io.BytesIO(csv_data), keep_default_na=False)
print(df.to_dict('records'))

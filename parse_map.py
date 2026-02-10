import json
import re

# The user provided the data in a previous turn, but I can't easily access the full text of previous turns if it's too long.
# However, I have it in the prompt background if I look at Step 2351.
# Since I can't "read" the prompt history as a file, I'll use the browser subagent to get the data FRESH from the URL provided,
# because the prompt history text I see is a bit fragmented in my memory window.

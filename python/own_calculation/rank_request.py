"""Request model for the paired ranks calculation."""

from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

Rank = Annotated[int, Field(ge=0, le=3)]
# Use a list, not a tuple, because calculate() accepts only lists.
Pair = Annotated[list[Rank], Field(min_length=2, max_length=2)]


class RankRequest(BaseModel):
    """One [l2, cosine] pair per query. Zero means not found in the top three."""

    model_config = ConfigDict(strict=True, extra="forbid")
    ranks: list[Pair] = Field(min_length=1, max_length=100)

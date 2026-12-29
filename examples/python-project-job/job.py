from demand import shortage_weeks

INPUT = [25, 31, 28, 34, 35, 37, 32]


def calculate(sales):
    return {"shortage_weeks": shortage_weeks(sales, stock=225)}

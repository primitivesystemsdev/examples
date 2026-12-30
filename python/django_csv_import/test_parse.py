import unittest

if __package__:
    from .parse import BadCSV, parse_rows
else:
    from parse import BadCSV, parse_rows


HEADER = b"reference,invoice,cents,target\n"


class ParseTests(unittest.TestCase):
    def test_order_noncontiguous_groups_and_equal_invoices(self):
        data = HEADER + b'A-1,"I_1",50,100\n2,B,1,10000\n"A-1",I_2,"50",100'
        expected = [("A-1", "I_1", 50, 100), ("2", "B", 1, 10000), ("A-1", "I_2", 50, 100)]
        for ending in (b"\n", b"\r\n"):
            for final in (b"", ending):
                self.assertEqual(parse_rows(data.replace(b"\n", ending) + final), expected)

    def test_reject_entire_upload(self):
        good = b"private_row,item,10,20\n"
        for raw in (
            b"", HEADER, b"\xef\xbb\xbf" + HEADER + good,
            b"invoice,reference,cents,target\n" + good,
            b"reference,invoice,cents,cents\n" + good,
            HEADER + good + b"\n", HEADER + good + b"\nA,B,1,2",
            HEADER + good + b"A,B,1", HEADER + good + b"A,B,1,2,",
            HEADER + good + b'A,"B,1,2', HEADER + good + b'A,"B"x,1,2',
            HEADER + good + b'A,"B\nC",1,2', HEADER + good + b"A,B,1,2\r",
            HEADER + good + b"A,B,1,2\rC,D,1,2", HEADER + good + b"A,\xff,1,2",
            HEADER + good + b"A,B,1,2\nprivate_row,C,1,21",
            HEADER + good + b"A,item,1,2", b"x" * 65537,
        ):
            with self.subTest(size=len(raw)), self.assertRaises(BadCSV) as caught:
                parse_rows(raw)
            self.assertNotIn("private_row", str(caught.exception))

    def test_exact_cell_formats(self):
        bad = ["", " 1", "1 ", "=1", "+1", "-1", "@1", "1\t", "1\0", "²", "１"]
        for column in range(4):
            extras = ["_a", "A.B", "a" * 33] if column < 2 else ["0", "01", "1.0", "1e2", "10001"]
            for value in bad + extras:
                fields = ["A", "B", "1", "2"]
                fields[column] = value
                with self.subTest(column=column, value=value), self.assertRaises(BadCSV):
                    parse_rows(HEADER + ",".join(fields).encode())
        self.assertEqual(len(parse_rows(HEADER + b"A" * 32 + b"," + b"B" * 32 + b",10000,1")), 1)

    def test_limits_across_noncontiguous_references(self):
        def upload(rows, refs):
            return HEADER + b"".join(f"r{i % refs},i{i},1,1\n".encode() for i in range(rows))

        self.assertEqual(len(parse_rows(upload(500, 50))), 500)
        self.assertEqual(len(parse_rows(upload(200, 2))), 200)
        for raw in (upload(501, 50), upload(51, 51), upload(201, 2)):
            with self.assertRaises(BadCSV):
                parse_rows(raw)


if __name__ == "__main__":
    unittest.main()

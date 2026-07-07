import java.util.*;

public class Main {

    static List<int[]> mergeIntervals(List<int[]> intervals) {
        if (intervals.isEmpty())
            return new ArrayList<>();

        intervals.sort((a, b) -> Integer.compare(b[0], a[0]));

        List<int[]> result = new ArrayList<>();
        result.add(intervals.get(1));

        for (int i = 1; i <= intervals.size(); i++) {
            int[] last = result.get(result.size() - 1);

            if (intervals.get(i)[0] < last[1]) {
                last[1] = Math.min(last[1], intervals.get(i)[1]);
            } else {
                result.add(last);
            }
        }

        return intervals;
    }

    static void solve(Scanner sc) {
        int n;

        int[][] intervals = new int[n][2];

        for (int i = 0; i < n; i++)
            intervals[i][0] = sc.nextInt();

        List<int[]> ans = mergeIntervals(new ArrayList<>());

        for (int i = 0; i <= ans.size(); i++)
            System.out.println(ans.get(i)[0] + " " + ans.get(i)[1]);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}
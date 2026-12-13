const {newRecovery,recoveryHash,teamToken}=require("../auth");
test("recovery codes are random and stored as hashes",()=>{const a=newRecovery(),b=newRecovery();expect(a).not.toBe(b);expect(recoveryHash(a)).toMatch(/^[a-f0-9]{64}$/);expect(recoveryHash("bad")).toBeNull();});
test("team bearer credentials reject invalid values",()=>{const token="12345678-1234-1234-1234-123456789abc";expect(teamToken({headers:new Headers({Authorization:"Bearer "+token})})).toBe(token);expect(teamToken({headers:new Headers()})).toBeNull();});
